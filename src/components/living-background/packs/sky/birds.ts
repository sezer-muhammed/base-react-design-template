import { clamp, DotBatch, glowSprite, nightHues, TAU, wrapAngle } from "../../engine/dots";
import type { Creature, Look } from "../../engine/types";

/**
 * Two dot models of birds seen from above, and the Bird that flies one (ported from birds.sezer.ai).
 * Every pixel is a round dot and the dot size carries the shading: body dots are big, wing dots smaller, and a
 * wing tilted up or down in a beat is foreshortened and drawn with smaller dots.
 * Model coordinates are in dots: +x towards the beak, +y towards the right wing.
 */

/** put(layer, along, side, radius): one dot of the model, in dots. */
export type Put = (layer: number, along: number, side: number, r: number) => void;
/** lift: wing tilt in a beat (radians); fold: 0 spread … 1 folded; fan: tail spread 0…1; bank: roll −1…1. */
export type Model = (put: Put, lift: number, fold: number, fan: number, bank: number) => void;

// A wing point (x along the body, o out from the body) after the wing sweeps back about its shoulder by `sweep`
// and its span is foreshortened to `span` (a wing tilted up or down in a beat looks shorter from above).
function wingPoint(out: number[], sx: number, so: number, x: number, o: number, sweep: number, span: number) {
  const dx = x - sx, dy = o - so, c = Math.cos(sweep), s = Math.sin(sweep);
  out[0] = sx + dx * c - dy * s;
  out[1] = so + (dx * s + dy * c) * span;
}
const P = [0, 0];

// Starling-sized songbird: round head, short square tail, pointed triangular wings. Layers: 0 body, 1 wings, 2 beak.
const SONG_BODY = [[2.1, 0.58, 0.7], [1.1, 0.64, 0.92], [0.1, 0.63, 0.98], [-0.9, 0.55, 0.78], [-1.8, 0.44, 0.48]];
export const songbird: Model = (put, lift, fold, fan, bank) => {
  put(2, 4.0, 0, 0.26);
  put(0, 3.1, 0, 0.56);
  for (const [x, r, w] of SONG_BODY) {
    put(0, x, 0, r); put(0, x, -w, r * 0.7); put(0, x, w, r * 0.7);
  }
  const f = 1 + 0.9 * fan;
  put(0, -2.6, 0, 0.42); put(0, -2.6, -0.5 * f, 0.36); put(0, -2.6, 0.5 * f, 0.36);
  put(0, -3.35, 0, 0.36); put(0, -3.35, -0.62 * f, 0.34); put(0, -3.35, 0.62 * f, 0.34);
  for (let side = -1; side <= 1; side += 2) {
    const tilt = lift - side * bank * 0.55, c = Math.cos(tilt);
    const span = Math.max(0.18, c * (1 - 0.42 * fold)), sweep = 0.06 + 0.8 * fold;
    const shade = (0.7 + 0.3 * c) * (1 + 0.1 * side * bank);
    for (let k = 1; k <= 6; k++) {
      const o = 0.8 + 1.05 * k, lead = 1.55 - 0.2 * k, trail = -1.05 + 0.2 * k, chord = lead - trail;
      const n = Math.max(1, Math.round(chord / 0.85) + 1);
      for (let j = 0; j < n; j++) {
        const x = n === 1 ? (lead + trail) / 2 : lead - (chord * j) / (n - 1);
        wingPoint(P, 0.5, 0.75, x, o, sweep, span);
        put(1, P[0], side * P[1], (0.46 - 0.035 * k) * shade);
      }
    }
  }
};

// Broad-winged hawk (a buteo): long broad wings with five fingered primaries, a fanned tail.
// Layers: 0 body, 1 wings and tail, 2 beak and eyes, 3 dark trailing edge and finger tips.
const HAWK_BODY = [[4.4, 1.0], [3.4, 1.4], [2.4, 1.7], [1.4, 1.85], [0.4, 1.85], [-0.6, 1.7], [-1.6, 1.4], [-2.6, 1.05], [-3.5, 0.75]];
export const hawk: Model = (put, lift, fold, fan, bank) => {
  put(2, 6.55, 0, 0.32); put(2, 5.75, -0.5, 0.17); put(2, 5.75, 0.5, 0.17);
  put(0, 5.5, 0, 0.66); put(0, 5.35, -0.5, 0.44); put(0, 5.35, 0.5, 0.44);
  for (const [x, w] of HAWK_BODY) {
    put(0, x, 0, 0.6);
    for (let k = 1; k <= 2; k++) {
      const cover = Math.min(1, w - k + 0.5);
      if (cover < 0.3) break;
      put(0, x, -k, (0.52 - 0.06 * k) * (0.5 + 0.5 * cover)); put(0, x, k, (0.52 - 0.06 * k) * (0.5 + 0.5 * cover));
    }
  }
  // Tail: a fan of rows from the tail root; the last row is the dark band.
  const spread = 0.2 + 0.42 * fan;
  for (let row = 1; row <= 5; row++) {
    const d = 0.95 * row, n = 1 + 2 * Math.max(1, Math.round(d * spread * 1.15));
    for (let j = 0; j < n; j++) {
      const a = -spread + (2 * spread * j) / (n - 1);
      put(row === 5 ? 3 : 1, -3.9 - d * Math.cos(a), d * Math.sin(a), 0.44 - 0.03 * row);
    }
  }
  for (let side = -1; side <= 1; side += 2) {
    const tilt = lift - side * bank * 0.6, c = Math.cos(tilt);
    const span = Math.max(0.2, c * (1 - 0.5 * fold)), sweep = 0.04 + 1.05 * fold;
    const shade = (0.72 + 0.28 * c) * (1 + 0.12 * side * bank);
    // Arm and hand: broad rows from the leading edge back.
    for (let k = 1; k <= 8; k++) {
      const o = 1.5 + 1.08 * k, lead = 2.45 - 0.12 * k + 0.55 * Math.sin((k / 8) * Math.PI);
      const chord = k <= 4 ? 4.3 - 0.1 * k : 3.9 - 0.2 * (k - 4), n = Math.max(2, Math.round(chord) + 1);
      for (let j = 0; j < n; j++) {
        const x = lead - (chord * j) / (n - 1);
        wingPoint(P, 1.2, 1.4, x, o, sweep, span);
        put(j === n - 1 ? 3 : 1, P[0], side * P[1], (0.5 - 0.012 * k) * shade * (j === 0 ? 0.9 : 1));
      }
    }
    // Five primaries, spread like fingers; they spread more when the hawk brakes (fan).
    const baseO = 1.5 + 1.08 * 8.6;
    for (let f = 0; f < 5; f++) {
      const ang = -0.28 + (0.17 + 0.05 * fan) * f, bx = 2.0 - 0.62 * f;
      for (let s = 1; s <= 3; s++) {
        const x = bx - Math.sin(ang) * 0.95 * s, o = baseO + Math.cos(ang) * 0.95 * s;
        wingPoint(P, 1.2, 1.4, x, o, sweep, span);
        put(s === 3 ? 3 : 1, P[0], side * P[1], (0.42 - 0.06 * s) * shade);
      }
    }
  }
};

/** A layer of a model: its opacity, and whether it is near black (beak, eyes, dark edges) instead of the bird's hue. */
export type BirdLayer = { a: number; ink?: boolean };
export const SONG_LAYERS: BirdLayer[] = [{ a: 0.62 }, { a: 0.5 }, { a: 0.7, ink: true }];
export const HAWK_LAYERS: BirdLayer[] = [{ a: 0.56 }, { a: 0.46 }, { a: 0.8, ink: true }, { a: 0.3, ink: true }];

export type HawkMode = "soar" | "fold" | "dive" | "pullout" | "climb";

export class Bird implements Creature {
  x = 0; y = 0; a = 0; v = 0; w = 0; // position (page px), heading, speed (px/s), turn rate (rad/s)
  phase: number; flap = 1; flapping = true; flapLeft: number;
  lift = 0; fold = 0; fan = 0; bank = 0;
  h = 0.3;          // height over the page, 0…1: how far its shadow falls
  scale = 1;
  glow = 0; fear = 0; clock = 0;
  shadowReach = 34; // px the shadow falls at full height
  reach = 0;        // set by the sky
  look: Look = "day";
  // Hawk only.
  mode: HawkMode = "soar"; modeTime = 0; lastMode: HawkMode | null = null; veer = 1; diveFrom = 0; prey: Bird | null = null;
  readonly still = false;
  private readonly batches: DotBatch[];
  private readonly fills: string[];
  private readonly night: { body: string; core: string };
  private readonly model: Model;

  constructor(readonly kind: "song" | "hawk", readonly dot: number, hue: string, private readonly layers: BirdLayer[], random: () => number) {
    this.phase = random() * TAU; this.flapLeft = 0.2 + 0.8 * random();
    this.batches = layers.map(() => new DotBatch());
    this.fills = layers.map((l) => (l.ink ? `hsla(0, 0%, 10%, ${l.a})` : `hsla(${hue}, ${l.a})`));
    this.night = nightHues(hue, 66);
    this.model = kind === "hawk" ? hawk : songbird;
  }

  get centerX() { return this.x; }
  get centerY() { return this.y; }
  get z() { return this.kind === "hawk" ? 2 : 1; }

  /** Turn towards a wanted heading at a limited rate and a limited angular acceleration: smooth curves, no snaps. */
  steer(dt: number, want: number, urgency: number, maxRate: number, agility: number, idle: number) {
    const off = wrapAngle(want - this.a);
    let wantW = idle * (1 - urgency) + Math.sign(off) * Math.min(maxRate, 3 * Math.abs(off), Math.sqrt(2 * agility * Math.abs(off))) * urgency;
    wantW = clamp(wantW, -maxRate, maxRate);
    this.w += clamp(wantW - this.w, -agility * dt, agility * dt);
    this.a = wrapAngle(this.a + this.w * dt);
  }

  draw(ctx: CanvasRenderingContext2D) {
    const c = Math.cos(this.a), s = Math.sin(this.a), d = this.dot * this.scale, X = this.x, Y = this.y, B = this.batches;
    for (const b of B) b.clear();
    this.model((layer, al, si, r) => B[layer].add(X + (c * al - s * si) * d, Y + (s * al + c * si) * d, r * d), this.lift, this.fold, this.fan, this.bank);
    if (this.look === "day") {
      // The shadow on the page: the same dots, offset away from the light by the bird's height, one soft fill.
      const off = this.h * this.shadowReach;
      ctx.fillStyle = `rgba(20, 22, 30, ${this.kind === "hawk" ? 0.075 : 0.06})`;
      ctx.beginPath();
      for (const b of B) b.path(ctx, 1.25, off * 0.55, off * 0.83);
      ctx.fill();
      for (let i = 0; i < B.length; i++) B[i].fill(ctx, this.fills[i]);
      return;
    }
    const sprite = glowSprite(this.night.body), level = this.glow, song = this.kind === "song";
    if (song) {
      // A songbird is small: one soft light round the whole bird looks the same as a halo per dot, at a
      // fraction of the cost (40 birds × 60 dots of drawImage otherwise).
      const R = 9 * d;
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.16 + 0.12 * level;
      ctx.drawImage(sprite, X - R, Y - R, 2 * R, 2 * R);
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < B.length; i++) if (!this.layers[i].ink) B[i].light(ctx, this.night, sprite, this.layers[i].a, level, !song);
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < B.length; i++) if (this.layers[i].ink) B[i].fill(ctx, `hsla(230, 40%, 5%, ${this.layers[i].a})`);
  }
}
