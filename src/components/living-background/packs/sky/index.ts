import { clamp, ease, smoothstep, TAU, wrapAngle } from "../../engine/dots";
import type { Creature, Look, Pack, PackFactory, Pointer, View } from "../../engine/types";
import { Bird, HAWK_LAYERS, SONG_LAYERS } from "./birds";

/**
 * Sky pack: dot-art birds seen from above, behind the page (ported from birds.sezer.ai).
 * - A murmuration of small birds: boids with seven nearest neighbours each, as starlings do (Ballerini et al.
 *   2008), turning at a limited rate so every path is a smooth curve, flapping in bursts and gliding between.
 * - A hawk soars in slow circles above the flock and now and then stoops at the pointer (without one, at a bird
 *   of the flock). Its shadow on the page shows its height: wide apart while it soars, meeting the bird where it
 *   strikes. The flock flashes apart when it dives and closes up again behind it.
 * - Day: flat dots and a faint shadow. Night: the dots glow.
 * Delete this folder (and its line in ../index.ts) if a product does not use it.
 */

type Target = { x: number; y: number; vx: number; vy: number; on: boolean };

export class Sky implements Pack {
  birds: Bird[] = [];
  hawk: Bird | null = null;
  private width = 0; private height = 0; private viewHeight = 800; private small: boolean | null = null;
  private time = 0; private viewMid = -1;
  private L = 0; private speed = 0; private orbitR = 100; private ring = 0;
  private readonly roost = { x: 0, y: 0 };
  private orbit = { x: 0, y: 0 };
  private look: Look = "day";
  private readonly target: Target = { x: 0, y: 0, vx: 0, vy: 0, on: false };
  private nextStoop: number;
  private readonly nb = new Int16Array(7); private readonly nd = new Float32Array(7);

  constructor(private readonly flockHues: string[], private readonly hawkHue: string, private readonly random: () => number = Math.random) {
    this.nextStoop = this.rand(5, 8);
  }

  private rand(a: number, b: number) { return a + this.random() * (b - a); }

  get creatures(): Creature[] { return this.hawk ? [...this.birds, this.hawk] : this.birds; }

  /** Fit to the page. The flock is rebuilt only when the page switches between phone and desktop size. */
  resize(width: number, height: number, view: View) {
    if (width <= 0 || height <= 0) return;
    const small = width < 700;
    this.width = width; this.height = height; this.viewHeight = view.height || 800;
    if (small === this.small) { this.clampInside(); return; }
    this.small = small;
    const dot = small ? 2.7 : 3.3, count = small ? 22 : 40;
    if (this.viewMid < 0) this.viewMid = view.top + this.viewHeight / 2;
    this.L = 7.5 * dot;          // body length in px
    this.speed = 4.3 * this.L;   // cruising, px per second
    this.updateRoost();
    this.birds = [];
    for (let i = 0; i < count; i++) {
      const b = new Bird("song", dot * this.rand(0.92, 1.08), this.flockHues[i % this.flockHues.length], SONG_LAYERS, this.random);
      const r = Math.sqrt(this.random()) * this.L * 4, t = this.random() * TAU;
      b.x = this.roost.x + Math.cos(t) * r * 1.6; b.y = this.roost.y + Math.sin(t) * r;
      b.a = 0.3 + this.rand(-0.3, 0.3); b.v = this.speed; b.h = 0.32;
      b.shadowReach = 34; b.clock = this.random() * 100;
      b.reach = 8 * b.dot + 34 * 0.5 + 4;
      this.birds.push(b);
    }
    const hd = small ? 3.4 : 4.6, hk = new Bird("hawk", hd, this.hawkHue, HAWK_LAYERS, this.random);
    hk.mode = "soar"; hk.modeTime = 0; hk.h = 1; hk.shadowReach = small ? 46 : 70; hk.scale = 1.05;
    hk.reach = 16.5 * hd * 1.1 + hk.shadowReach + 6;
    this.orbitR = clamp(0.11 * Math.min(width, 1.5 * this.viewHeight), 80, 140);
    this.updateOrbit(0);
    hk.x = this.orbit.x + this.orbitR; hk.y = this.orbit.y; hk.a = -Math.PI / 2; hk.v = 0.62 * this.speed;
    this.hawk = hk;
    this.setLook(this.look);
  }

  private clampInside() {
    for (const b of this.birds) { b.x = clamp(b.x, -40, this.width + 40); b.y = clamp(b.y, 0, this.height); }
  }

  setLook(look: Look) {
    this.look = look;
    for (const c of this.creatures) (c as Bird).look = look;
  }

  /** The flock in rows round a point, the hawk over it, wings spread and still. */
  gather(x: number, y: number) {
    this.birds.forEach((b, i) => {
      b.x = x + ((i % 8) - 3.5) * this.L * 0.9; b.y = y + (Math.floor(i / 8) - 2) * this.L * 0.7;
      b.a = 0; b.lift = 0; b.fold = 0;
    });
    const hk = this.hawk;
    if (hk) { hk.x = x; hk.y = y; hk.a = -0.3; hk.lift = 0; hk.fold = 0; hk.h = 1; hk.scale = 1.08; }
  }

  // The flock's wandering centre: a slow drift across the reader's view.
  private updateRoost() {
    const t = this.time, W = this.width, vh = this.viewHeight;
    const ax = this.small ? 0.22 : 0.3;
    this.roost.x = W * (0.5 + ax * Math.sin(t * 0.052 + 0.6) + 0.06 * Math.sin(t * 0.13));
    this.roost.y = clamp(this.viewMid + vh * (0.24 * Math.sin(t * 0.081 + 1.2)), vh * 0.3, Math.max(vh * 0.3, this.height - vh * 0.3));
  }

  // The hawk's circle: a slow drift across the upper half of the reader's view.
  private updateOrbit(dt: number) {
    const t = this.time, W = this.width, vh = this.viewHeight;
    const x = W * (0.5 - (this.small ? 0.12 : 0.24) * Math.sin(t * 0.027 + 2)), y = this.viewMid - 0.12 * vh + 0.08 * vh * Math.sin(t * 0.043);
    const goalY = clamp(y, this.orbitR + 20, Math.max(this.orbitR + 20, this.height - this.orbitR - 20));
    if (!dt) { this.orbit = { x, y: goalY }; return; }
    const k = ease(dt, 3.5);
    this.orbit.x += (x - this.orbit.x) * k;
    this.orbit.y += (goalY - this.orbit.y) * k;
  }

  /** Advance by dt seconds in steps of a sixtieth at most. */
  step(dt: number, view: View, pointer: Pointer) {
    if (!this.hawk) return;
    let left = Math.min(dt, 0.1);
    while (left > 1e-5) { const h = Math.min(left, 1 / 60); this.advance(h, view, pointer); left -= h; }
  }

  private advance(dt: number, view: View, pointer: Pointer) {
    this.time += dt;
    this.viewMid += (view.top + view.height / 2 - this.viewMid) * ease(dt, 2.2);
    this.updateRoost(); this.updateOrbit(dt);
    const t = this.target;
    if (pointer.on) {
      const k = ease(dt, 0.15);
      t.vx = t.on ? t.vx + ((pointer.x - t.x) / dt - t.vx) * k : 0;
      t.vy = t.on ? t.vy + ((pointer.y - t.y) / dt - t.vy) * k : 0;
      t.x = pointer.x; t.y = pointer.y;
    }
    t.on = pointer.on;
    this.updateHawk(dt, view);
    this.updateFlock(dt, pointer);
  }

  /* The hawk: soar in circles; stoop (fold, dive, pull out, climb back). */
  private updateHawk(dt: number, view: View) {
    const hk = this.hawk!, L = this.L, o = this.orbit;
    hk.modeTime += dt;
    let want = hk.a, urgency = 0, maxRate = 1.1, agility = 1.6, wantV = 0.62 * this.speed;
    let wantFold = 0, wantFan = 0.25, wantH = 1, flapping = false;
    if (hk.mode === "soar") {
      // Circle the orbit point: tangent plus a pull back to the ring.
      const rx = o.x - hk.x, ry = o.y - hk.y, far = Math.hypot(rx, ry) || 1;
      this.ring = (this.ring || this.orbitR) + (this.orbitR - (this.ring || this.orbitR)) * ease(dt, 3);
      const inward = clamp((far - this.ring) / (0.5 * this.ring), -1, 1.5);
      want = Math.atan2(rx / far + (ry / far) * inward, -ry / far + (rx / far) * inward); urgency = 0.9;
      flapping = hk.modeTime < 1.2 && hk.lastMode === "climb";
      // Now and then: stoop at the pointer while it is on screen, or at a bird of the flock without one.
      this.nextStoop -= dt;
      if (this.nextStoop <= 0) {
        const p = this.target, onScreen = p.on && p.y > view.top + 40 && p.y < view.top + view.height - 20;
        hk.prey = onScreen ? null : this.birds[Math.floor(this.random() * this.birds.length)];
        hk.mode = "fold"; hk.modeTime = 0; hk.veer = this.random() < 0.5 ? -1 : 1;
      }
    } else {
      const aim = this.aim();
      const ax = aim.x - hk.x, ay = aim.y - hk.y, dist = Math.hypot(ax, ay) || 1;
      if (hk.mode === "fold") {
        // Swing round to the target, wings coming in.
        want = Math.atan2(ay, ax); urgency = 1; maxRate = 2.8; agility = 7; wantV = 0.8 * this.speed;
        wantFold = 1; wantFan = 0.1; wantH = 1;
        if (hk.modeTime > 0.55 || Math.abs(wrapAngle(want - hk.a)) < 0.3) { hk.mode = "dive"; hk.modeTime = 0; hk.diveFrom = dist; }
      } else if (hk.mode === "dive") {
        want = Math.atan2(ay, ax); urgency = 1; maxRate = 3.2; agility = 9; wantV = 4.2 * this.speed;
        wantFold = 1; wantFan = 0; wantH = 0.12 + 0.88 * clamp(dist / (hk.diveFrom || dist), 0, 1);
        const passing = Math.cos(wrapAngle(Math.atan2(ay, ax) - hk.a)) < 0 && dist < 3 * L;
        if (dist < 0.8 * L || passing || hk.modeTime > 2.6) { hk.mode = "pullout"; hk.modeTime = 0; }
      } else if (hk.mode === "pullout") {
        // Throw the wings open, fan the tail, brake and bank away.
        urgency = 0.3; want = hk.a + hk.veer * 1.2; maxRate = 2.2; agility = 4; wantV = 0.9 * this.speed;
        wantFold = -0.15; wantFan = 1; wantH = 0.2; flapping = hk.modeTime > 0.35;
        if (hk.modeTime > 1.1) { hk.mode = "climb"; hk.modeTime = 0; }
      } else {
        // Climb: beat back up to height and drift back to the circle.
        const rx = o.x - hk.x, ry = o.y - hk.y;
        want = Math.atan2(ry, rx); urgency = 0.7; maxRate = 1.3; agility = 2.2; wantV = 0.85 * this.speed;
        wantFold = 0; wantFan = 0.5; wantH = 1; flapping = true;
        if (hk.modeTime > 2.6 && Math.hypot(rx, ry) < this.orbitR * 1.6) { hk.mode = "soar"; hk.lastMode = "climb"; hk.modeTime = 0; this.nextStoop = this.rand(13, 22); }
      }
    }
    // Stay on the page.
    const lx = hk.x + Math.cos(hk.a) * 2 * L, ly = hk.y + Math.sin(hk.a) * 2 * L;
    const ex = smoothstep(0, 3 * L, -lx + L) - smoothstep(0, 3 * L, lx - this.width + L);
    const ey = smoothstep(0, 3 * L, -ly + L) - smoothstep(0, 3 * L, ly - this.height + L);
    if (ex || ey) { const wx = Math.cos(want) * urgency + 2 * ex, wy = Math.sin(want) * urgency + 2 * ey; want = Math.atan2(wy, wx); urgency = Math.min(1, Math.hypot(wx, wy)); }
    hk.steer(dt, want, urgency, maxRate, agility, 0.12 * Math.sin(this.time * 0.3));
    hk.v += (wantV - hk.v) * ease(dt, wantV > hk.v ? (hk.mode === "dive" ? 0.45 : 0.8) : 0.6);
    hk.x += Math.cos(hk.a) * hk.v * dt; hk.y += Math.sin(hk.a) * hk.v * dt;
    hk.fold += (wantFold - hk.fold) * ease(dt, 0.18);
    hk.fan += (wantFan - hk.fan) * ease(dt, 0.25);
    hk.h += (wantH - hk.h) * ease(dt, hk.mode === "climb" ? 1.2 : 0.12);
    hk.scale = 0.82 + 0.26 * hk.h;
    hk.bank += (clamp(hk.w * 0.55, -0.75, 0.75) - hk.bank) * ease(dt, 0.25);
    hk.flap += ((flapping ? 1 : 0) - hk.flap) * ease(dt, 0.2);
    hk.phase += TAU * 2.6 * dt;
    hk.lift = hk.flap * 0.95 * Math.sin(hk.phase) + (1 - hk.flap) * 0.06 * (1 - hk.fold);
    if (hk.flap > 0.05) hk.fold = Math.max(hk.fold, hk.flap * 0.3 * Math.max(0, Math.cos(hk.phase)));
    hk.glow += ((hk.mode === "dive" ? 1 : hk.mode === "fold" ? 0.5 : 0) - hk.glow) * ease(dt, 0.25);
  }

  // Where the hawk aims: the pointer (led a little by its speed), or its chosen bird.
  private aim() {
    const hk = this.hawk!, p = this.target;
    if (hk.prey) return { x: hk.prey.x, y: hk.prey.y };
    const lead = Math.min(0.35, (Math.hypot(p.x - hk.x, p.y - hk.y) / Math.max(hk.v, 1)) * 0.4);
    return { x: p.x + p.vx * lead, y: p.y + p.vy * lead };
  }

  /* The flock: seven nearest neighbours each, a roost to come back to, a hawk to flee, a pointer to dodge. */
  private updateFlock(dt: number, pointer: Pointer) {
    const B = this.birds, n = B.length, L = this.L, K = this.nb.length, nb = this.nb, nd = this.nd;
    const hk = this.hawk!, stooping = hk.mode === "dive" || hk.mode === "fold" || hk.mode === "pullout";
    const fearR = stooping ? 9 * L : 3.2 * L;
    for (let i = 0; i < n; i++) {
      const b = B[i];
      // Seven nearest, by insertion into a short sorted list.
      let m = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const o = B[j], d = (o.x - b.x) * (o.x - b.x) + (o.y - b.y) * (o.y - b.y);
        if (m < K || d < nd[K - 1]) {
          let q = m < K ? m++ : K - 1;
          while (q > 0 && nd[q - 1] > d) { nd[q] = nd[q - 1]; nb[q] = nb[q - 1]; q--; }
          nd[q] = d; nb[q] = j;
        }
      }
      let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0;
      for (let q = 0; q < m; q++) {
        const o = B[nb[q]], d = Math.sqrt(nd[q]) || 1, dx = b.x - o.x, dy = b.y - o.y;
        const sep = 1 - d / (1.15 * L);
        if (sep > 0) { sx += (dx / d) * sep; sy += (dy / d) * sep; }
        ax += Math.cos(o.a); ay += Math.sin(o.a);
        cx += o.x; cy += o.y;
      }
      cx = m ? cx / m - b.x : 0; cy = m ? cy / m - b.y : 0;
      const cd = Math.hypot(cx, cy) || 1, coh = smoothstep(0.4 * L, 2.5 * L, cd);
      const al = Math.hypot(ax, ay) || 1;
      let dx = Math.cos(b.a) * 0.7 + (ax / al) * 0.9 + (cx / cd) * coh + sx * 2.4;
      let dy = Math.sin(b.a) * 0.7 + (ay / al) * 0.9 + (cy / cd) * coh + sy * 2.4;
      // Roost: come back towards the flock's wandering centre when strayed.
      const rx = this.roost.x - b.x, ry = this.roost.y - b.y, rd = Math.hypot(rx, ry) || 1;
      const rp = smoothstep(2.5 * L, 8 * L, rd) * 1.3;
      dx += (rx / rd) * rp; dy += (ry / rd) * rp;
      // The hawk: flee from where it is over the page, harder when it stoops.
      let fear = 0;
      const hx = b.x - hk.x, hy = b.y - hk.y, hd = Math.hypot(hx, hy) || 1;
      if (hd < fearR) {
        fear = (1 - hd / fearR) * (stooping ? 1 : 0.35);
        dx += (hx / hd) * fear * 5; dy += (hy / hd) * fear * 5;
      }
      // The pointer: a small dodge.
      if (pointer.on) {
        const px = b.x - pointer.x, py = b.y - pointer.y, pd = Math.hypot(px, py) || 1, r = 3.4 * L;
        if (pd < r) { const k = (1 - pd / r) * 1.8; dx += (px / pd) * k; dy += (py / pd) * k; }
      }
      // Page edges: look ahead and turn back in before getting there.
      const ahead = 2.5 * L, fx = b.x + Math.cos(b.a) * ahead, fy = b.y + Math.sin(b.a) * ahead;
      dx += 3 * (smoothstep(0, 3 * L, L - fx) - smoothstep(0, 3 * L, fx - this.width + L));
      dy += 3 * (smoothstep(0, 3 * L, L - fy) - smoothstep(0, 3 * L, fy - this.height + L));
      b.clock += dt;
      const idle = 0.45 * Math.sin(b.clock * 0.9 + i);
      b.fear += (fear - b.fear) * ease(dt, fear > b.fear ? 0.08 : 0.9);
      b.steer(dt, Math.atan2(dy, dx), clamp(Math.hypot(dx, dy) / 2, 0.15, 1), 2.9 + 3 * b.fear, 9 + 14 * b.fear, idle);
      const wantV = this.speed * (1 + 0.12 * Math.sin(b.clock * 0.7 + i * 1.7)) * (1 + 1.2 * b.fear);
      b.v += (wantV - b.v) * ease(dt, wantV > b.v ? 0.25 : 0.7);
      b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
      // Wings: flap in bursts, glide between; always flap when fleeing or speeding up.
      b.flapLeft -= dt;
      if (b.flapLeft <= 0) { b.flapping = !b.flapping; b.flapLeft = b.flapping ? this.rand(0.45, 1.1) : this.rand(0.35, 1.0); }
      const flapOn = b.flapping || b.fear > 0.2 || wantV > b.v * 1.12 ? 1 : 0;
      b.flap += (flapOn - b.flap) * ease(dt, 0.09);
      b.phase += TAU * (5.2 + 2.2 * b.fear) * dt;
      b.lift = b.flap * 1.1 * Math.sin(b.phase) + (1 - b.flap) * 0.1;
      b.fold = b.flap * 0.5 * Math.max(0, Math.cos(b.phase)) + 0.25 * clamp(Math.abs(b.w) / 3 - 0.3, 0, 1);
      b.bank += (clamp(b.w * 0.3, -0.8, 0.8) - b.bank) * ease(dt, 0.12);
      b.fan += (clamp(Math.abs(b.w) / 3, 0, 1) - b.fan) * ease(dt, 0.2);
      b.glow += (b.fear - b.glow) * ease(dt, 0.3);
    }
  }
}

/** The flock in sky, indigo, teal, blue and purple tokens; the hawk in bronze. */
export const skyPack: PackFactory = ({ token, random }) =>
  new Sky(["sky", "indigo", "teal", "blue", "purple"].map(token), token("bronze"), random);
