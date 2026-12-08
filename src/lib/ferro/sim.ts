/**
 * Ferrofluid simulation (ported from the reviewed prototype, playground/ferrofluid; measurements and sources in
 * its ANALYSIS.md and research/REPORT.md).
 *
 * A few hundred "beads" in an overdamped carrier, as in the reference tank (drops pressed against a wall in
 * brine). Double-density relaxation (Clavet et al. 2005) gives pressure, cohesion (surface tension) and a
 * near-pressure that stops clumping; pair viscosity damps wobble. Magnets have a smoothed on/off level and a
 * capacity; free beads are handed to magnets that need fluid, pulled by a softened, saturating force, and
 * released when the magnet switches off. Optional gravity and a reservoir that absorbs falling beads and emits
 * them under active magnets.
 *
 * Scale: lengths are CSS pixels; `spacing` is the bead spacing. Time is seconds, fixed step 1/120 s.
 * Pure TypeScript, no DOM: safe to import anywhere and to test in Node.
 */

export type Theme = "light" | "dark";
export type LookMode = "ink" | "data";

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ simulation */

export interface SimParams {
  /** Bead spacing in px; sets the size of every blob. */
  spacing: number;
  /** Gravity in px/s² (down). 0 = a flat, gravity-free tank. */
  gravity: number;
  /** Carrier drag, 1/s: how fast free motion settles (reference: falls at constant speed => drag-dominated). */
  drag: number;
  /** Pair viscosity, 1/s: damps wobble and stretching (reference: one overshoot, ζ ≈ 0.25). */
  viscosity: number;
  /** Cohesion (surface tension) 0..1.5: how hard the surface pulls in; higher = rounder, faster pinch-off. */
  tension: number;
  /** Pressure stiffness (dimensionless, ~0.04–0.1). */
  stiffness: number;
  /** Near-pressure (anti-clumping) stiffness. */
  nearStiffness: number;
  /** Rest density (≈1.6 for hex packing at h = 2·spacing). */
  restDensity: number;
  /** Magnet pull multiplier. */
  field: number;
  /** Time for a magnet to switch on/off, s (reference columns rise in ~0.2 s). */
  magnetTau: number;
  /** Beads emitted per second per magnet from the reservoir. */
  emitRate: number;
  /** XSPH velocity smoothing 0..1: neighbours move together, so a drop falls as one drop, not as spray. */
  coherence: number;
}

export const DEFAULT_SIM: SimParams = {
  spacing: 5,
  gravity: 0,
  drag: 5,
  viscosity: 6,
  tension: 0.85,
  stiffness: 0.06,
  nearStiffness: 0.18,
  restDensity: 1.9,
  field: 1,
  magnetTau: 0.09,
  emitRate: 110,
  coherence: 0.35,
};

export interface Magnet {
  x: number;
  y: number;
  /** Target level 0..1 (set this). */
  on: number;
  /** Smoothed level (read). */
  s: number;
  /** How many beads it holds. */
  cap: number;
  /** Beads currently assigned (read). */
  count: number;
  /** Optional category of beads it accepts (data mode). -1 = any. */
  cat: number;
  /** Core radius in px: inside it the pull fades, so a blob keeps its own round shape. 0 = auto. */
  core: number;
}

export interface Reservoir {
  /** y of the surface in px (top of the pool). */
  y: number;
  /** Category of the pool (usually 0). */
  cat: number;
  /** Beads stored in the pool (mass conservation: beads fall in, and are emitted under active magnets). */
  stored: number;
  /** Rosensweig cones: global level 0..1 (added to the level from magnets near the surface). */
  spikes: number;
  /** Cone spacing in px (reference ≈ 0.45 magnet pitch). */
  spikeSpacing: number;
  /** Cone height in px at full level. */
  spikeHeight: number;
  /** How strongly magnets near the surface raise cones (0..1). */
  spikeFromMagnets: number;
  /** Gentle surface ripple amplitude in px. */
  ripple: number;
}

export interface Pointer {
  x: number;
  y: number;
  /** 0..1, eased in/out by the engine. */
  k: number;
  active: boolean;
  mode: "attract" | "repel" | "none";
  radius: number;
  strength: number;
}

export const DT = 1 / 120;

export class FerroSim {
  readonly capacity: number;
  n = 0; // high-water mark of used slots
  x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array; vx: Float32Array; vy: Float32Array;
  hx: Float32Array; hy: Float32Array; // home positions (chart mode)
  rad: Float32Array; // render radius multiplier
  cat: Uint8Array; alive: Uint8Array; hasHome: Uint8Array; tgt: Int32Array;
  rho: Float32Array; rhoN: Float32Array; dx: Float32Array; dy: Float32Array; delay: Float32Array;
  magnets: Magnet[] = [];
  reservoir: Reservoir | null = null;
  pointer: Pointer = { x: 0, y: 0, k: 0, active: false, mode: "attract", radius: 90, strength: 1 };
  params: SimParams;
  width = 300; height = 150;
  time = 0;
  homeK = 70; // spring to home, 1/s²
  private stepN = 0;
  private rand: () => number;
  // grid
  private cell = 10; private gw = 1; private gh = 1;
  private cellStart = new Int32Array(1); private cellCount = new Int32Array(1); private order: Int32Array; private cellOf: Int32Array;

  constructor(capacity = 1024, params: Partial<SimParams> = {}, seed = 1) {
    this.capacity = capacity;
    const F = () => new Float32Array(capacity);
    this.x = F(); this.y = F(); this.px = F(); this.py = F(); this.vx = F(); this.vy = F(); this.hx = F(); this.hy = F();
    this.rad = F(); this.rho = F(); this.rhoN = F(); this.dx = F(); this.dy = F(); this.delay = F();
    this.cat = new Uint8Array(capacity); this.alive = new Uint8Array(capacity); this.hasHome = new Uint8Array(capacity);
    this.tgt = new Int32Array(capacity).fill(-1); this.order = new Int32Array(capacity); this.cellOf = new Int32Array(capacity);
    this.params = { ...DEFAULT_SIM, ...params };
    this.rand = rng(seed);
  }

  random() { return this.rand(); }

  setSize(w: number, h: number) { this.width = w; this.height = h; }

  /** Add a bead; returns its index or -1 when full. */
  add(x: number, y: number, cat = 0, vx = 0, vy = 0): number {
    let i = -1;
    for (let k = 0; k < this.n; k++) if (!this.alive[k]) { i = k; break; }
    if (i < 0) { if (this.n >= this.capacity) return -1; i = this.n++; }
    this.x[i] = this.px[i] = x; this.y[i] = this.py[i] = y; this.vx[i] = vx; this.vy[i] = vy;
    this.cat[i] = cat; this.alive[i] = 1; this.hasHome[i] = 0; this.tgt[i] = -1; this.rad[i] = 1; this.delay[i] = 0;
    return i;
  }

  /** Add `count` beads in a disc (a blob) around (cx, cy). */
  addBlob(cx: number, cy: number, count: number, cat = 0) {
    const s = this.params.spacing;
    for (let k = 0; k < count; k++) {
      const a = k * 2.39996323, r = s * 0.62 * Math.sqrt(k + 0.5);
      this.add(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cat);
    }
  }

  clear() { this.alive.fill(0); this.n = 0; this.magnets = []; if (this.reservoir) this.reservoir.stored = 0; }

  addMagnet(x: number, y: number, cap: number, on = 1, cat = -1, core = 0): Magnet {
    const m: Magnet = { x, y, on, s: 0, cap, count: 0, cat, core };
    this.magnets.push(m);
    return m;
  }

  liveCount() { let c = 0; for (let i = 0; i < this.n; i++) c += this.alive[i]; return c; }

  /** Advance by `seconds` in fixed steps. */
  advance(seconds: number) {
    const steps = Math.max(0, Math.round(seconds / DT));
    for (let k = 0; k < steps; k++) this.step();
  }

  step() {
    const P = this.params, dt = DT, s = P.spacing, h = 2 * s, n = this.n;
    const { x, y, px, py, vx, vy, alive, tgt } = this;
    this.time += dt; this.stepN++;

    // magnets ease toward their target level
    const ease = 1 - Math.exp(-dt / Math.max(0.005, P.magnetTau));
    for (const m of this.magnets) m.s += (m.on - m.s) * ease;
    // pointer eases in/out
    const pt = this.pointer;
    pt.k += ((pt.active && pt.mode !== "none" ? 1 : 0) - pt.k) * (1 - Math.exp(-dt / 0.12));

    if (this.stepN % 3 === 1) this.assign();
    if (this.reservoir) this.emit(dt);

    // external forces, drag, prediction
    const g = P.gravity, drag = Math.exp(-P.drag * dt), field = P.field;
    const KM = 150 * field; // magnet pull (1/s²: px/s² per px of distance, up to the saturation distance)
    const sat = 2.2 * s;     // saturation distance: beyond it the pull is constant => terminal speed
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      if (this.delay[i] > 0) { this.delay[i] -= dt; px[i] = x[i]; py[i] = y[i]; continue; }
      let ax = 0, ay = 0;
      const t = tgt[i];
      if (t >= 0) {
        const m = this.magnets[t];
        const ddx = m.x - x[i], ddy = m.y - y[i], d = Math.hypot(ddx, ddy) + 1e-6;
        const core = m.core || s * Math.sqrt(m.cap) * 0.5; // ≈ the blob's own radius: inside it, tension shapes the blob
        const e = Math.max(0, d - core * 0.8);
        const f = KM * m.s * Math.min(e, sat) / d * (0.25 + 0.75 * Math.min(1, e / sat));
        ax += ddx * f; ay += ddy * f;
        ay += g * (1 - m.s) * 0.9; // a weak magnet lets gravity win: sagging, drips
      } else if (this.hasHome[i]) {
        const ddx = this.hx[i] - x[i], ddy = this.hy[i] - y[i], d = Math.hypot(ddx, ddy) + 1e-6;
        const f = this.homeK * Math.min(d, 4 * s) / d;
        ax += ddx * f; ay += ddy * f;
      } else ay += g;
      if (pt.k > 0.01) {
        const ddx = pt.x - x[i], ddy = pt.y - y[i], d = Math.hypot(ddx, ddy) + 1e-6;
        if (d < pt.radius) {
          const w = 1 - d / pt.radius, f = pt.strength * pt.k * w * w * 2600 / d * (pt.mode === "repel" ? -1 : 1);
          ax += ddx * f; ay += ddy * f;
        }
      }
      vx[i] = (vx[i] + ax * dt) * drag; vy[i] = (vy[i] + ay * dt) * drag;
      px[i] = x[i]; py[i] = y[i];
      x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }

    this.buildGrid(h);
    this.buildPairs(h);
    this.relax(h, dt);
    this.bounds();

    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      vx[i] = (x[i] - px[i]) / dt; vy[i] = (y[i] - py[i]) / dt;
    }
    this.viscosityXsph(h, dt);
    this.absorb();
  }

  /** Hand free beads to magnets that need fluid (nearest first); release beads of switched-off magnets. */
  private assign() {
    const { x, y, alive, tgt, cat } = this, n = this.n, M = this.magnets;
    for (const m of M) m.count = 0;
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const t = tgt[i];
      if (t >= M.length) { tgt[i] = -1; continue; }
      if (t >= 0) {
        if (M[t].on < 0.5) tgt[i] = -1; else M[t].count++;
      }
    }
    // over capacity: let go of the lowest beads first (they drip off the bottom)
    for (let k = 0; k < M.length; k++) {
      const m = M[k];
      while (m.count > m.cap) {
        let lo = -1, ly = -Infinity;
        for (let i = 0; i < n; i++) if (tgt[i] === k && y[i] > ly) { ly = y[i]; lo = i; }
        if (lo < 0) break;
        tgt[lo] = -1; m.count--;
      }
    }
    // free beads, once; then each magnet that needs fluid takes its nearest
    const free: number[] = [];
    for (let i = 0; i < n; i++) if (alive[i] && tgt[i] < 0 && !this.hasHome[i]) free.push(i);
    if (!free.length) return;
    for (let k = 0; k < M.length && free.length; k++) {
      const m = M[k];
      if (m.on < 0.5) continue;
      let need = m.cap - m.count;
      while (need > 0 && free.length) {
        let best = -1, bd = Infinity;
        for (let f = 0; f < free.length; f++) {
          const i = free[f];
          if (m.cat >= 0 && cat[i] !== m.cat) continue;
          const d = (x[i] - m.x) ** 2 + (y[i] - m.y) ** 2;
          if (d < bd) { bd = d; best = f; }
        }
        if (best < 0) break;
        tgt[free[best]] = k; free[best] = free[free.length - 1]; free.pop(); m.count++; need--;
      }
    }
  }

  /** Blob diameter a magnet's capacity makes, px. */
  blobDiameter(cap: number) { return 2 * Math.sqrt(cap * 0.87 / Math.PI) * this.params.spacing; }

  /** Height (px) of the mound the reservoir raises under magnets that draw fluid from it, smoothed. */
  private moundLvl = new Float32Array(32); private moundT = -1;
  moundLevels(out: Float32Array) {
    const R = this.reservoir, n = out.length;
    if (!R) { out.fill(0); return; }
    const dtR = this.moundT < 0 ? 1 : Math.max(0, this.time - this.moundT);
    this.moundT = this.time;
    const up = 1 - Math.exp(-dtR / 0.18), down = 1 - Math.exp(-dtR / 0.1);
    for (let k = 0; k < n; k++) {
      const xx = (k + 0.5) / n * this.width;
      let target = 0;
      for (const m of this.magnets) {
        if (m.on < 0.5 || m.s < 0.2 || m.count >= m.cap || R.stored <= 0 || m.y > R.y) continue;
        const D = this.blobDiameter(m.cap), hmax = Math.min((R.y - m.y) * 0.45, D * 0.55);
        target = Math.max(target, hmax * m.s * Math.exp(-(((xx - m.x) / (D * 0.7)) ** 2)));
      }
      this.moundLvl[k] += (target - this.moundLvl[k]) * (target > this.moundLvl[k] ? up : down);
      out[k] = this.moundLvl[k];
    }
  }
  private moundAt(x: number) {
    const k = Math.min(31, Math.max(0, Math.floor(x / this.width * 32)));
    return this.moundLvl[k];
  }

  private emitAcc = new Map<Magnet, number>();
  /** The reservoir feeds magnets that still need beads: a column rises from the surface below the magnet. */
  private emit(dt: number) {
    const R = this.reservoir!;
    if (R.stored <= 0) return;
    const s = this.params.spacing;
    for (const m of this.magnets) {
      if (m.on < 0.5 || m.s < 0.3 || m.count >= m.cap || (m.cat >= 0 && m.cat !== R.cat)) continue;
      // free beads already on their way count too
      const acc = (this.emitAcc.get(m) || 0) + this.params.emitRate * dt * m.s;
      let k = Math.floor(acc);
      this.emitAcc.set(m, acc - k);
      while (k-- > 0 && R.stored > 0 && m.count < m.cap) {
        const ex = m.x + (this.rand() - 0.5) * this.blobDiameter(m.cap) * 0.45;
        const i = this.add(ex, R.y - this.moundAt(ex) * 0.85 + s * 0.4, R.cat, 0, -30);
        if (i < 0) return;
        R.stored--;
        this.tgt[i] = this.magnets.indexOf(m); m.count++;
      }
    }
  }

  /** Free beads that sink below the reservoir surface become part of the pool. */
  private absorb() {
    const R = this.reservoir;
    if (!R) return;
    // a landed drop rests on the surface and drains into the pool over ~0.7 s, as in the reference
    const s = this.params.spacing, touch = R.y + s * 0.15, floor = R.y + s * 0.6, rate = DT * 1.6;
    for (let i = 0; i < this.n; i++) {
      if (!this.alive[i] || this.tgt[i] >= 0 || this.hasHome[i] || this.cat[i] !== R.cat || this.y[i] < touch) continue;
      if (this.y[i] > floor) { this.y[i] = floor; if (this.vy[i] > 0) this.vy[i] *= 0.3; }
      if (this.rand() < rate) { this.alive[i] = 0; R.stored++; }
    }
  }

  private buildGrid(h: number) {
    const n = this.n;
    this.cell = h;
    const gw = (this.gw = Math.max(1, Math.ceil(this.width / h) + 2)), gh = (this.gh = Math.max(1, Math.ceil(this.height / h) + 2));
    if (this.cellCount.length < gw * gh + 1) { this.cellCount = new Int32Array(gw * gh + 1); this.cellStart = new Int32Array(gw * gh + 1); }
    const cc = this.cellCount, cs = this.cellStart;
    cc.fill(0, 0, gw * gh + 1);
    for (let i = 0; i < n; i++) {
      if (!this.alive[i]) { this.cellOf[i] = -1; continue; }
      const cx = Math.min(gw - 1, Math.max(0, Math.floor(this.x[i] / h) + 1)), cy = Math.min(gh - 1, Math.max(0, Math.floor(this.y[i] / h) + 1));
      const c = cy * gw + cx;
      this.cellOf[i] = c; cc[c]++;
    }
    let acc = 0;
    for (let c = 0; c < gw * gh; c++) { cs[c] = acc; acc += cc[c]; cc[c] = 0; }
    cs[gw * gh] = acc;
    for (let i = 0; i < n; i++) { const c = this.cellOf[i]; if (c >= 0) this.order[cs[c] + cc[c]++] = i; }
  }

  /** Neighbour list, built once per step from the grid; the passes reuse it with current positions. */
  private plI = new Int32Array(4096); private plJ = new Int32Array(4096); private plN = 0;
  private buildPairs(h: number) {
    const { x, y, cellOf, order, cellStart: cs } = this, gw = this.gw, n = this.n, h2 = h * h * 1.1, nc = this.gw * this.gh;
    let m = 0;
    for (let i = 0; i < n; i++) {
      const c = cellOf[i];
      if (c < 0) continue;
      const xi = x[i], yi = y[i];
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const cc = c + oy * gw + ox;
        if (cc < 0 || cc >= nc) continue;
        for (let k = cs[cc], e = cs[cc + 1]; k < e; k++) {
          const j = order[k];
          if (j <= i) continue;
          const rx = x[j] - xi, ry = y[j] - yi;
          if (rx * rx + ry * ry >= h2) continue;
          if (m >= this.plI.length) {
            const a = new Int32Array(m * 2), b = new Int32Array(m * 2);
            a.set(this.plI); b.set(this.plJ); this.plI = a; this.plJ = b;
          }
          this.plI[m] = i; this.plJ[m] = j; m++;
        }
      }
    }
    this.plN = m;
  }

  /** Calls fn(i, j, q, rx, ry, r) for every listed pair still within h (positions as they are now). */
  private pairs(h: number, fn: (i: number, j: number, q: number, rx: number, ry: number, r: number) => void) {
    const { x, y, plI, plJ } = this, h2 = h * h, m = this.plN;
    for (let k = 0; k < m; k++) {
      const i = plI[k], j = plJ[k];
      const rx = x[j] - x[i], ry = y[j] - y[i], r2 = rx * rx + ry * ry;
      if (r2 >= h2 || r2 < 1e-12) continue;
      const r = Math.sqrt(r2);
      fn(i, j, r / h, rx, ry, r);
    }
  }

  /** Double-density relaxation: pressure, cohesion within a category, near-pressure across all. */
  private relax(h: number, dt: number) {
    const P = this.params, s = P.spacing, n = this.n;
    const { rho, rhoN, dx, dy, cat, x, y, alive } = this;
    rho.fill(0, 0, n); rhoN.fill(0, 0, n); dx.fill(0, 0, n); dy.fill(0, 0, n);
    this.pairs(h, (i, j, q) => {
      const a = 1 - q, a2 = a * a, a3 = a2 * a;
      if (cat[i] === cat[j]) { rho[i] += a2; rho[j] += a2; }
      rhoN[i] += a3; rhoN[j] += a3;
    });
    const k = P.stiffness * s, kn = P.nearStiffness * s, r0 = P.restDensity, ten = P.tension;
    // pressures (stored back into rho / rhoN)
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const e = rho[i] - r0;
      rho[i] = e > 0 ? k * e : k * e * ten;
      rhoN[i] = kn * rhoN[i];
    }
    this.pairs(h, (i, j, q, rx, ry, r) => {
      const a = 1 - q, same = cat[i] === cat[j];
      // displacement already in px (stiffness carries the dt² · 1/dt² scaling)
      const D = (same ? (rho[i] + rho[j]) * 0.5 * a : Math.max(0, (rho[i] + rho[j]) * 0.5) * a) + (rhoN[i] + rhoN[j]) * 0.5 * a * a;
      const ux = rx / r * D * 0.5, uy = ry / r * D * 0.5;
      dx[i] -= ux; dy[i] -= uy; dx[j] += ux; dy[j] += uy;
    });
    const lim = s * 0.5;
    for (let i = 0; i < n; i++) {
      if (!alive[i] || this.delay[i] > 0) continue;
      let ddx = dx[i], ddy = dy[i];
      const l = Math.hypot(ddx, ddy);
      if (l > lim) { ddx *= lim / l; ddy *= lim / l; }
      x[i] += ddx; y[i] += ddy;
    }
    void dt;
  }

  /**
   * Pair viscosity on approaching pairs (Clavet): damps wobble, keeps stretched necks smooth.
   * XSPH (same pass): blend each velocity toward its same-category neighbours, so a drop falls as one drop.
   */
  private viscosityXsph(h: number, dt: number) {
    const sig = this.params.viscosity, beta = sig * 0.002, c = this.params.coherence, n = this.n;
    const { vx, vy, cat, dx, dy, rho } = this;
    if (sig <= 0 && c <= 0) return;
    dx.fill(0, 0, n); dy.fill(0, 0, n); rho.fill(0, 0, n);
    this.pairs(h, (i, j, q, rx, ry, r) => {
      if (cat[i] !== cat[j]) return;
      const w = (1 - q) * (1 - q), ux = vx[j] - vx[i], uy = vy[j] - vy[i];
      dx[i] += ux * w; dy[i] += uy * w; dx[j] -= ux * w; dy[j] -= uy * w; rho[i] += w; rho[j] += w;
      if (sig > 0) {
        const nx = rx / r, ny = ry / r, u = -(ux * nx + uy * ny);
        if (u > 0) {
          const I = Math.min(u * 0.5, dt * (1 - q) * (sig * u + beta * u * u)) * 0.5;
          vx[i] -= nx * I; vy[i] -= ny * I; vx[j] += nx * I; vy[j] += ny * I;
        }
      }
    });
    if (c <= 0) return;
    for (let i = 0; i < n; i++) {
      if (!this.alive[i] || rho[i] <= 0) continue;
      const k = c / (rho[i] + 0.5);
      vx[i] += dx[i] * k; vy[i] += dy[i] * k;
    }
  }

  private bounds() {
    const s = this.params.spacing, m = s * 0.6, W = this.width, H = this.height, R = this.reservoir;
    const floor = R ? H + s * 4 : H - m;
    for (let i = 0; i < this.n; i++) {
      if (!this.alive[i]) continue;
      if (this.x[i] < m) this.x[i] = m; else if (this.x[i] > W - m) this.x[i] = W - m;
      if (this.y[i] < m) this.y[i] = m; else if (this.y[i] > floor) this.y[i] = floor;
    }
  }

  /** Spike level along the reservoir (n samples across the width), from the global level, magnets and pointer. */
  private spkLatch = new Uint8Array(32); private spkLvl = new Float32Array(32); private spkT = -1;
  spikeLevels(out: Float32Array) {
    const R = this.reservoir, n = out.length;
    if (!R) { out.fill(0); return; }
    const dtR = this.spkT < 0 ? 1 : Math.max(0, this.time - this.spkT);
    this.spkT = this.time;
    const ease = 1 - Math.exp(-dtR / 0.12);
    for (let k = 0; k < n; k++) {
      const xx = (k + 0.5) / n * this.width;
      let a = R.spikes;
      for (const m of this.magnets) {
        const d = Math.abs(R.y - m.y);
        if (m.s < 0.02) continue;
        const reach = Math.max(this.params.spacing * 9, R.spikeSpacing * 3);
        a += R.spikeFromMagnets * m.s * Math.exp(-(((xx - m.x) / (reach * 0.8)) ** 2)) * Math.exp(-d / reach);
      }
      const p = this.pointer;
      if (p.k > 0.01 && p.mode === "attract") {
        const d = Math.max(0, R.y - p.y);
        a += p.k * p.strength * Math.exp(-(((xx - p.x) / (p.radius * 0.7)) ** 2)) * Math.exp(-d / (p.radius * 0.9));
      }
      // subcritical onset with hysteresis (Richter & Barashenkov 2005): on above 0.5, off below 0.4
      if (this.spkLatch[k]) { if (a < 0.4) this.spkLatch[k] = 0; } else if (a > 0.5) this.spkLatch[k] = 1;
      const target = this.spkLatch[k] ? Math.min(1.3, 0.35 + a * 0.75) : 0;
      this.spkLvl[k] += (target - this.spkLvl[k]) * ease;
      out[k] = this.spkLvl[k];
    }
  }
}

/* ------------------------------------------------------------------ shapes: glyphs and charts */

/** 5×7 pixel font for digits, ':' and a few letters (Fetch-style glyphs on a magnet grid). */
export const FONT5x7: Record<string, string[]> = {
  "0": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["0", "0", "1", "0", "1", "0", "0"],
  " ": ["0", "0", "0", "0", "0", "0", "0"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
};

/** Cells (col, row) lit for `text` in the 5×7 font, one column gap between glyphs. */
export function glyphCells(text: string): { cells: [number, number][]; cols: number; rows: number } {
  const cells: [number, number][] = [];
  let x = 0;
  for (const ch of text) {
    const g = FONT5x7[ch] || FONT5x7[" "];
    for (let r = 0; r < 7; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === "1") cells.push([x + c, r]);
    x += g[0].length + 1;
  }
  return { cells, cols: Math.max(1, x - 1), rows: 7 };
}

/**
 * Lay magnets for `text` into a rect: one magnet per lit cell, `per` beads each. Existing magnets are
 * switched off (and reused by position) so the fluid flows from the old glyph to the new one.
 */
export function showGlyphs(sim: FerroSim, text: string, rect: { x: number; y: number; w: number; h: number }, per: number) {
  const { cells, cols, rows } = glyphCells(text);
  const pitch = Math.min(rect.w / cols, rect.h / rows);
  const ox = rect.x + (rect.w - pitch * cols) / 2 + pitch / 2, oy = rect.y + (rect.h - pitch * rows) / 2 + pitch / 2;
  const want = new Map<string, [number, number]>();
  for (const [c, r] of cells) want.set(Math.round(ox + c * pitch) + "," + Math.round(oy + r * pitch), [ox + c * pitch, oy + r * pitch]);
  const have = new Map<string, Magnet>();
  for (const m of sim.magnets) have.set(Math.round(m.x) + "," + Math.round(m.y), m);
  for (const [k, m] of have) { m.on = want.has(k) ? 1 : 0; m.cap = per; }
  for (const [k, [x, y]] of want) if (!have.has(k)) sim.addMagnet(x, y, per, 1, -1, pitch * 0.3);
  return pitch;
}
