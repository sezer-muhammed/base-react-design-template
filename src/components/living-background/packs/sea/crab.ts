import { clamp, DotBatch, ease, glowSprite, nightHues, wrapAngle } from "../../engine/dots";
import type { Creature, Look } from "../../engine/types";
import { CRAB_SHELL_LAYERS } from "./sprites";

/**
 * One crab, seen from above. The shell is a dot sprite; the eight legs and two claws are short chains of dots.
 * - Walk: crabs go sideways, in quick darts with pauses between. Each foot stays planted on the floor while the
 *   shell moves over it, then steps to catch up; the legs step in two alternating sets, so the gait ripples.
 * - At rest it snips its claws and turns a little. When a shark's nose comes close it turns to face the shark and
 *   raises both claws, wide open.
 * - Night (see engine/dots.ts): shell, legs and claws are lit from within; the eyes stay dark.
 * Lengths are in shell dots and scale with the dot size, so a small crab on a phone moves like a big one.
 */

const LEG = 1.75; // length of each of a leg's two segments, in dots

// Legs: four a side. side −1 is the crab's left; hip and rest are in shell dots (x right, y towards the back).
const LEGS = [-1, 1].flatMap((side) => [0, 1, 2, 3].map((k) => ({
  side, k, set: (k + (side > 0 ? 1 : 0)) % 2,
  hipX: side * 3.9, hipY: -1.6 + k * 1.15,
  restX: side * (6.4 - 0.4 * Math.abs(k - 1.5)), restY: -3.2 + k * 2.15,
  knee: k < 2 ? -side : side, // front legs bow forwards, back legs backwards
})));

type Foot = { x: number; y: number; fromX: number; fromY: number; swing: number }; // swing: 1 planted, <1 mid-step
type Mode = "pause" | "scuttle" | "creep";

/** What a crab sees of the sea for one step. */
export type CrabWorld = { width: number; height: number; range: number; threat: { x: number; y: number } | null };

export class Crab implements Creature {
  x = 0; y = 0; facing = -Math.PI / 2; // facing: the way its eyes point
  homeX = 0; homeY = 0;
  look: Look = "day";
  private vx = 0; private vy = 0;
  private mode: Mode = "pause"; private timer = 1;
  private goalX = 0; private goalY = 0; private dartSide = 1; private dartsLeft = 0;
  private wantFacing = -Math.PI / 2;
  private raise = 0;                       // 0 claws at rest … 1 raised at a shark
  private readonly snip = [9, 9];          // seconds since each claw last began to snip
  private snipsLeft = 0; private snipIn = 0;
  private readonly feet: Foot[] = LEGS.map(() => ({ x: 0, y: 0, fromX: 0, fromY: 0, swing: 1 }));
  private readonly fills: string[];
  private readonly limbFill: string;
  private readonly night: { body: string; core: string };
  private readonly limbs = new DotBatch();
  private readonly shell = CRAB_SHELL_LAYERS.map(() => new DotBatch());

  /** dot: px per shell dot; hue: an HSL tuple. */
  constructor(readonly dot: number, hue: string, private readonly random: () => number) {
    this.fills = CRAB_SHELL_LAYERS.map((l) => (l.ink ? `hsla(0, 0%, 12%, ${l.a})` : `hsla(${hue}, ${l.a})`));
    this.limbFill = `hsla(${hue}, 0.6)`;
    this.night = nightHues(hue);
  }

  private rand(a: number, b: number) { return a + this.random() * (b - a); }

  get centerX() { return this.x; }
  get centerY() { return this.y; }
  /** No dot is ever further than this from the shell's centre, claws raised and legs at full stretch included. */
  get reach() { return 11 * this.dot; }
  still = false; // true while it sits with every foot down and both claws at rest
  readonly z = 0; // walks the floor, under the swimmers

  place(x: number, y: number) {
    this.x = this.homeX = x; this.y = this.homeY = y; this.vx = this.vy = 0;
    this.mode = "pause"; this.timer = this.rand(0.5, 2);
    LEGS.forEach((leg, i) => {
      const f = this.feet[i], [wx, wy] = this.toWorld(leg.restX, leg.restY);
      f.x = wx; f.y = wy; f.swing = 1;
    });
  }

  /** Shell dots to page px. */
  private toWorld(lx: number, ly: number): [number, number] {
    const c = Math.cos(this.facing), s = Math.sin(this.facing), d = this.dot;
    return [this.x + (-s * lx - c * ly) * d, this.y + (c * lx - s * ly) * d];
  }

  private dart(world: CrabWorld) {
    // Sideways, a touch forwards or backwards; towards home when it has strayed, and never off the page.
    const d = this.dot, reach = this.rand(5, 15) * d, slant = this.rand(-0.3, 0.3);
    for (let tries = 0; tries < 2; tries++) {
      const a = this.facing + (Math.PI / 2) * this.dartSide + slant * this.dartSide;
      this.goalX = this.x + Math.cos(a) * reach; this.goalY = this.y + Math.sin(a) * reach;
      const strayed = Math.hypot(this.goalX - this.homeX, this.goalY - this.homeY) > world.range
        && Math.hypot(this.goalX - this.homeX, this.goalY - this.homeY) > Math.hypot(this.x - this.homeX, this.y - this.homeY);
      const off = this.goalX < 8 * d || this.goalX > world.width - 8 * d || this.goalY < 8 * d || this.goalY > world.height - 8 * d;
      if (!strayed && !off) break;
      this.dartSide = -this.dartSide;
    }
    this.goalX = clamp(this.goalX, 8 * d, Math.max(8 * d, world.width - 8 * d));
    this.goalY = clamp(this.goalY, 8 * d, Math.max(8 * d, world.height - 8 * d));
    this.mode = "scuttle";
  }

  update(dt: number, world: CrabWorld) {
    const d = this.dot;
    this.timer -= dt;
    const threat = world.threat, fear = threat ? Math.hypot(threat.x - this.x, threat.y - this.y) : Infinity;
    const scared = fear < 30 * d;
    this.raise += ((scared ? 1 : 0) - this.raise) * ease(dt, scared ? 0.16 : 0.7);
    if (fear < 14 * d) this.timer = Math.min(this.timer, 0.15); // too close: do not wait the pause out

    // 1. What it is doing.
    let wantVx = 0, wantVy = 0;
    if (this.mode === "pause") {
      if (scared && threat) this.wantFacing = Math.atan2(threat.y - this.y, threat.x - this.x); // face the shark
      // Claw snips: one or two quick ones, either claw or both.
      this.snipIn -= dt;
      if (this.snipsLeft > 0 && this.snipIn <= 0) {
        const which = this.random();
        if (which < 0.7) this.snip[0] = 0;
        if (which > 0.3) this.snip[1] = 0;
        this.snipsLeft--; this.snipIn = this.rand(0.28, 0.5);
      }
      if (this.timer <= 0 && !(scared && fear > 14 * d)) {
        const pick = this.random();
        if (this.dartsLeft > 0 || pick < 0.62 || scared) {
          // A dart, or the next leg of one. A scared crab darts away from the shark.
          if (this.dartsLeft > 0) this.dartsLeft--;
          else { this.dartsLeft = Math.floor(this.rand(0, 2.6)); if (this.random() < 0.5) this.dartSide = -this.dartSide; }
          if (scared && threat) {
            const c = Math.cos(this.facing), s = Math.sin(this.facing);
            this.dartSide = (threat.x - this.x) * -s + (threat.y - this.y) * c > 0 ? -1 : 1;
          }
          this.dart(world);
        } else if (pick < 0.84) {
          // A little turn on the spot.
          this.wantFacing = this.facing + this.rand(0.3, 0.9) * (this.random() < 0.5 ? -1 : 1); this.timer = this.rand(0.7, 1.6);
        } else {
          this.mode = "creep"; this.timer = this.rand(0.6, 1.5);
        }
      }
    } else if (this.mode === "scuttle") {
      // Dart to the goal: quick off the mark, braking to a stop on it.
      const gx = this.goalX - this.x, gy = this.goalY - this.y, left = Math.hypot(gx, gy);
      if (left < 0.25 * d) {
        this.mode = "pause";
        this.timer = this.dartsLeft > 0 ? this.rand(0.12, 0.45) : this.rand(1.2, 4.2);
        if (this.dartsLeft === 0) { this.snipsLeft = Math.floor(this.rand(0, 3.4)); this.snipIn = this.rand(0.3, 1.2); }
      } else {
        const top = Math.min(10.5 * d * (1 + 0.6 * this.raise), Math.sqrt(2 * 50 * d * left));
        wantVx = (gx / left) * top; wantVy = (gy / left) * top;
      }
    } else {
      // Creep forwards, slowly.
      wantVx = Math.cos(this.facing) * 2.4 * d; wantVy = Math.sin(this.facing) * 2.4 * d;
      const [nx, ny] = [this.x + wantVx, this.y + wantVy];
      if (this.timer <= 0 || nx < 8 * d || nx > world.width - 8 * d || ny < 8 * d || ny > world.height - 8 * d) {
        this.mode = "pause"; this.timer = this.rand(0.8, 3); this.snipsLeft = Math.floor(this.rand(0, 2.5)); this.snipIn = this.rand(0.2, 0.9);
      }
    }

    // 2. Move: speed changes at a limited rate, the shell turns at a limited rate.
    const ax = wantVx - this.vx, ay = wantVy - this.vy, need = Math.hypot(ax, ay), most = 60 * d * dt;
    if (need > most) { this.vx += (ax / need) * most; this.vy += (ay / need) * most; } else { this.vx = wantVx; this.vy = wantVy; }
    this.x += this.vx * dt; this.y += this.vy * dt;
    const swing = wrapAngle(this.wantFacing - this.facing);
    this.facing = wrapAngle(this.facing + clamp(swing * 4, -2.4, 2.4) * dt);

    // 3. Feet. A planted foot stays where it is; once the shell has moved it too far from where the leg would
    //    rest, the leg steps there (and a little ahead). Only one of the two sets of legs is in the air at a time.
    const speed = Math.hypot(this.vx, this.vy), lead = Math.min(0.13, (1.5 * d) / Math.max(speed, 1));
    const reachLimit = (speed > 1.5 * d ? 1.3 : 0.6) * d;
    const inAir = [false, false];
    LEGS.forEach((leg, i) => { if (this.feet[i].swing < 1) inAir[leg.set] = true; });
    LEGS.forEach((leg, i) => {
      const f = this.feet[i], [rx, ry] = this.toWorld(leg.restX, leg.restY);
      const tx = rx + this.vx * lead, ty = ry + this.vy * lead;
      if (f.swing >= 1) {
        const strain = Math.hypot(f.x - rx, f.y - ry);
        if (strain > 4 * d) { f.x = tx; f.y = ty; } // left far behind (the crab was moved): just put it down
        else if (strain > reachLimit && !inAir[1 - leg.set]) { f.swing = 0; f.fromX = f.x; f.fromY = f.y; inAir[leg.set] = true; }
      }
      if (f.swing < 1) {
        f.swing = Math.min(1, f.swing + dt / 0.1);
        const t = f.swing * f.swing * (3 - 2 * f.swing);
        f.x = f.fromX + (tx - f.fromX) * t; f.y = f.fromY + (ty - f.fromY) * t;
      }
    });
    this.snip[0] += dt; this.snip[1] += dt;
    this.still = speed === 0 && Math.abs(swing) < 0.002 && !inAir[0] && !inAir[1]
      && this.snip[0] > 0.5 && this.snip[1] > 0.5 && Math.abs((scared ? 1 : 0) - this.raise) < 0.004;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const d = this.dot, c = Math.cos(this.facing), s = Math.sin(this.facing), limbs = this.limbs;
    const dotAt = (x: number, y: number, r: number) => limbs.add(x, y, r * d);
    limbs.clear();

    // Legs and claws first, so the shell sits on top of the hips.
    LEGS.forEach((leg, i) => {
      // Two-segment leg from hip to foot: the knee sits off the straight line by what the two segments allow.
      const f = this.feet[i], [hx, hy] = this.toWorld(leg.hipX, leg.hipY);
      let fx = f.x - hx, fy = f.y - hy;
      const reach = Math.hypot(fx, fy) || 1, span = Math.min(reach, 2 * LEG * d * 0.999);
      fx = hx + (fx / reach) * span; fy = hy + (fy / reach) * span;
      const bow = Math.sqrt(Math.max(0, (LEG * d) ** 2 - (span / 2) ** 2)) * leg.knee;
      const kx = (hx + fx) / 2 - ((fy - hy) / span) * bow, ky = (hy + fy) / 2 + ((fx - hx) / span) * bow;
      dotAt(kx, ky, 0.3); dotAt((kx + fx) / 2, (ky + fy) / 2, 0.27);
      dotAt(fx, fy, f.swing < 1 ? 0.19 : 0.23); // a lifted foot looks a little smaller
    });
    for (let i = 0; i < 2; i++) {
      // Arm: shoulder, elbow, hand. At rest the claws are held in front; raised, the arms spread wide and forward.
      const side = i === 0 ? -1 : 1, up = this.raise;
      const sx = side * 2.7, sy = -2.7;
      const ex = sx + side * (2.1 + 0.6 * up), ey = sy - 1 - 0.9 * up;
      const hx = ex + side * (-0.7 + 0.9 * up), hy = ey - 2 - 0.4 * up;
      const [wsx, wsy] = this.toWorld(sx, sy), [wex, wey] = this.toWorld(ex, ey), [whx, why] = this.toWorld(hx, hy);
      dotAt((wsx + wex) / 2, (wsy + wey) / 2, 0.3); dotAt(wex, wey, 0.32); dotAt((wex + whx) / 2, (wey + why) / 2, 0.3);
      dotAt(whx, why, 0.44);
      // Pincer: two fingers that open and close. A snip shuts fast, holds, then opens slowly.
      const t = this.snip[i], shut = t < 0.06 ? t / 0.06 : t < 0.12 ? 1 : Math.max(0, 1 - (t - 0.12) / 0.26);
      const open = (0.5 + 0.55 * up) * (1 - 0.9 * shut);
      const aim = Math.atan2(why - wey, whx - wex);
      for (const half of [-1, 1]) {
        const a = aim + (half * open) / 2;
        dotAt(whx + Math.cos(a) * 1.05 * d, why + Math.sin(a) * 1.05 * d, 0.3);
        dotAt(whx + Math.cos(a) * 1.9 * d, why + Math.sin(a) * 1.9 * d, 0.22);
      }
    }
    const shell = this.shell;
    for (let l = 0; l < CRAB_SHELL_LAYERS.length; l++) {
      const dots = CRAB_SHELL_LAYERS[l].dots;
      shell[l].clear();
      for (let i = 0; i < dots.length; i += 3) {
        shell[l].add(this.x + (-s * dots[i] - c * dots[i + 1]) * d, this.y + (c * dots[i] - s * dots[i + 1]) * d, dots[i + 2] * d);
      }
    }

    if (this.look === "day") {
      limbs.fill(ctx, this.limbFill);
      for (let l = 0; l < CRAB_SHELL_LAYERS.length; l++) shell[l].fill(ctx, this.fills[l]);
      return;
    }
    // Night: limbs and shell lit from within, the eyes dark.
    const sprite = glowSprite(this.night.body);
    limbs.light(ctx, this.night, sprite, 0.6, 0.35);
    for (let l = 0; l < CRAB_SHELL_LAYERS.length; l++) {
      if (!CRAB_SHELL_LAYERS[l].ink) shell[l].light(ctx, this.night, sprite, CRAB_SHELL_LAYERS[l].a, 0.35);
    }
    ctx.globalCompositeOperation = "source-over";
    for (let l = 0; l < CRAB_SHELL_LAYERS.length; l++) {
      if (CRAB_SHELL_LAYERS[l].ink) shell[l].fill(ctx, `hsla(230, 40%, 5%, ${CRAB_SHELL_LAYERS[l].a})`);
    }
  }
}
