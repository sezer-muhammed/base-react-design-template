import { clamp, DotBatch, ease, glowSprite, nightHues, smoothstep, Sparks, TAU, wrapAngle } from "../../engine/dots";
import type { Creature, Look } from "../../engine/types";
import { SHARK_FIN_HINGE, SHARK_JOINTS, SHARK_LAYERS, SHARK_WIDTH } from "./sprites";

/**
 * One shark: a steered head towing a spine, with the dot sprite laid along that spine.
 * - Spine: one joint per sprite station. Each joint is pulled to a fixed distance from the joint ahead of it and may
 *   bend only a few degrees against it, so the whole body curves through a turn and straightens out of it.
 * - Swim: a wave travels down the body, small at the head and wide at the tail (the measured carangiform envelope).
 *   The tail beats faster to go faster; speed follows the beat, so a shark that stops beating glides and slows.
 * - Steering: the head turns at a limited rate, inside a limited turn radius, towards a blend of wander, home range,
 *   page edges, other sharks and (when hunting) the target.
 * - Night (see engine/dots.ts): the same dots, lit from within; brighter the faster it swims, shedding sparks in a dash.
 * Lengths are in body lengths and times in seconds, so a small shark on a phone moves like a big one on a desktop.
 */

const JOINTS = SHARK_JOINTS;
const STRIDE = 0.7;       // body lengths per tail beat (fish hold 0.6–0.8 across their speed range)
const BEAT_IDLE = 0.25;   // beats per second before any speed comes of it
const WAVELENGTH = 0.95;  // length of the body wave, in body lengths
const MAX_BEND = 0.11;    // most one joint may bend against the next, in radians (27 joints: a full U at the limit)

const CRUISE = 0.16;      // body lengths per second
const BURST = 0.85;
const TURN_RADIUS = 0.36; // tightest turn, in body lengths (bonnethead sharks turn inside 0.37)
const TURN_RATE = 2.5;    // fastest turn, in radians per second (they average about 150° a second)

/** Share of the tail's sideways swing that reaches a point s of the way down the body (0 nose, 1 tail tip). */
const envelope = (s: number) => (0.02 - 0.0825 * s + 0.1625 * s * s) / 0.1;

const ENVELOPE = Float32Array.from({ length: JOINTS }, (_, j) => envelope(j / (JOINTS - 1)));
const WAVE_LAG = Float32Array.from({ length: JOINTS }, (_, j) => (TAU * j) / (JOINTS - 1) / WAVELENGTH);


export type SharkMode = "cruise" | "stalk" | "burst" | "glide";
export type Target = { x: number; y: number; vx: number; vy: number };

/** What a shark sees of the sea for one step. */
export type SharkWorld = {
  width: number; height: number; // the page, in px
  range: number;                 // how far a shark strays above or below its home line
  target: Target | null;         // what a hunting shark goes for, and a frenzied one circles
  sharks: Shark[];
};

export class Shark implements Creature {
  x = 0; y = 0;          // nose
  heading = 0; turn = 0; // radians, radians per second
  speed = 0;             // px per second
  mode: SharkMode = "cruise";
  next = 0;              // seconds until this shark may hunt again
  arousal = 0;           // 0 calm … 1 frenzied; the sea sets it, the shark eases into it
  homeY = 0;
  look: Look = "day";
  readonly length: number;
  private modeTime = 0;
  private heat = 0;      // eased arousal
  private beat = BEAT_IDLE; private phase = 0; private swing = 0; // tail beats per second, wave phase, tail swing in px
  private veer: number;  // which way it peels off after a strike, and circles in a frenzy
  private clock: number; // private time for the wander, so no two sharks weave alike
  private lean = 0; private finL = 0; private finR = 0;
  // Spine joints, nose first: where the towed chain is (p), where the swimming wave puts it (q), which way it points (t).
  private readonly px = new Float32Array(JOINTS); private readonly py = new Float32Array(JOINTS);
  private readonly qx = new Float32Array(JOINTS); private readonly qy = new Float32Array(JOINTS);
  private readonly tx = new Float32Array(JOINTS); private readonly ty = new Float32Array(JOINTS);
  private readonly fills: string[];
  private readonly batches = SHARK_LAYERS.map(() => new DotBatch());
  private readonly night: { body: string; core: string };
  private readonly sparks = new Sparks();
  private glow = 0; // eased brightness at night: 0 cruising … 1 at full burst

  /** dot: px per sprite dot; hue: an HSL tuple such as "196, 90%, 44%". */
  constructor(readonly dot: number, hue: string, private readonly random: () => number) {
    this.length = (JOINTS - 1) * dot;
    this.clock = random() * 1000;
    this.veer = random() < 0.5 ? -1 : 1;
    this.fills = SHARK_LAYERS.map((l) => (l.ink ? `hsla(0, 0%, 12%, ${l.a})` : `hsla(${hue}, ${l.a})`));
    this.night = nightHues(hue);
  }

  /** Put the shark somewhere, cruising, body straight behind the nose. */
  place(x: number, y: number, heading: number) {
    this.x = x; this.y = y; this.heading = heading; this.turn = 0;
    this.speed = CRUISE * this.length; this.beat = BEAT_IDLE + CRUISE / STRIDE; this.swing = 0.07 * this.length;
    this.mode = "cruise"; this.modeTime = 0;
    for (let j = 0; j < JOINTS; j++) {
      this.px[j] = x - Math.cos(heading) * j * this.dot;
      this.py[j] = y - Math.sin(heading) * j * this.dot;
    }
  }

  /** The middle of the body: what other sharks keep clear of, and the centre of the square it is drawn in. */
  get midX() { return this.px[JOINTS >> 1]; }
  get midY() { return this.py[JOINTS >> 1]; }
  get centerX() { return this.midX; }
  get centerY() { return this.midY; }
  /** No dot is ever further than this from the middle, however the body bends or the tail swings. */
  get reach() { return 0.62 * this.length; }
  readonly still = false; // a shark never stops swimming
  readonly z = 1;          // swims over the crabs
  get hunting() { return this.mode === "stalk" || this.mode === "burst"; }

  hunt() { this.mode = "stalk"; this.modeTime = 0; }

  private rest() {
    this.mode = "glide"; this.modeTime = 0;
    // Calm sharks wait a good while between strikes; frenzied ones come straight back.
    this.next = this.heat > 0.5 ? 0.8 + this.random() * 2 : 7 + this.random() * 9;
    this.veer = this.random() < 0.5 ? -1 : 1;
  }

  update(dt: number, world: SharkWorld) {
    const L = this.length, cos = Math.cos(this.heading), sin = Math.sin(this.heading);
    this.heat += (this.arousal - this.heat) * ease(dt, this.arousal > this.heat ? 0.7 : 2.2);
    const hot = this.heat, target = world.target;
    this.clock += dt * (1 + hot); this.modeTime += dt;

    // 1. Where to go. Every pull is a vector; their sum is the wanted heading and its length the urgency.
    //    With nothing pulling, the shark just weaves (a turn rate, not a heading, so cruising stays gentle).
    let dx = 0, dy = 0, idleTurn = 0, gain = 1.4;
    let wantSpeed = CRUISE * (1 + 1.3 * hot) * (1 + 0.15 * Math.sin(this.clock * 0.31));
    let radius = TURN_RADIUS * (1 - 0.25 * hot), agility = 1.6 + 5 * hot; // radians per second²: how briskly a turn starts
    if (this.hunting && !target) this.rest();
    if (this.hunting && target) {
      // Aim ahead of a moving target (pursuit), less so up close where the lead would overshoot.
      const far = Math.hypot(target.x - this.x, target.y - this.y), lead = Math.min(0.4, (far / Math.max(this.speed, 1)) * 0.5);
      const ax = target.x + target.vx * lead - this.x, ay = target.y + target.vy * lead - this.y, aim = Math.hypot(ax, ay) || 1;
      dx = ax / aim; dy = ay / aim; gain = 4; agility = 9 + 4 * hot; radius = 0.3 - 0.06 * hot;
      const off = Math.abs(wrapAngle(Math.atan2(dy, dx) - this.heading));
      if (this.mode === "stalk") {
        // Swing the head round first, picking up a little speed; go once it points at the target.
        wantSpeed = CRUISE * 3.2;
        if (off < 0.6 || this.modeTime > 1.8) { this.mode = "burst"; this.modeTime = 0; }
      } else {
        wantSpeed = BURST * (1 + 0.3 * hot) * (off > 1.2 ? 0.6 : 1);
        if (far < 0.09 * L || this.modeTime > 4) this.rest();
      }
    } else {
      // Wander: three slow sines that never line up the same way twice.
      const t = this.clock, weave = 0.55 * Math.sin(t * 0.23) + 0.3 * Math.sin(t * 0.51 + 1.7) + 0.2 * Math.sin(t * 0.97 + 4.1);
      idleTurn = weave * (0.24 + 0.5 * hot);
      if (this.mode === "glide") {
        // After a strike: stop beating, peel off to one side and coast.
        idleTurn = this.veer * 0.6 * Math.exp(-this.modeTime); wantSpeed = CRUISE * 0.9;
        if (this.modeTime > 1.5 + (1 - hot)) this.mode = "cruise";
      }
      // Home range: a pull back to the shark's own stretch of the page, growing as it strays.
      const away = this.y - this.homeY;
      dy -= Math.sign(away) * smoothstep(0.55 * world.range, 1.2 * world.range, Math.abs(away)) * (1 - 0.8 * hot);
      // A frenzied shark circles the target, drawn in to a ring about a body length out.
      if (hot > 0.05 && target) {
        const rx = target.x - this.x, ry = target.y - this.y, far = Math.hypot(rx, ry) || 1, ring = 0.75 * L;
        const inward = clamp((far - ring) / ring, -1, 1.5);
        dx += hot * ((-ry / far) * this.veer + (rx / far) * inward);
        dy += hot * ((rx / far) * this.veer + (ry / far) * inward);
      }
    }
    // Page edges: look where the nose will be shortly and steer back in before it gets there. On a narrow page
    // the shark may swim partly off the sides, and a hunter may leave the page to reach its target.
    const ahead = 0.45 * L + this.speed * 1.2, fx = this.x + cos * ahead, fy = this.y + sin * ahead;
    const slack = this.hunting ? 0.6 * L : 0.1 * L, slackX = slack + clamp((3.2 * L - world.width) / 2, 0, 1.2 * L);
    dx += 2 * (smoothstep(0, 0.5 * L, -slackX - fx) - smoothstep(0, 0.5 * L, fx - world.width - slackX));
    dy += 2 * (smoothstep(0, 0.5 * L, 0.2 * L - slack - fy) - smoothstep(0, 0.5 * L, fy - world.height + 0.2 * L - slack));
    // Keep apart: steer away from another shark's body when the two come within about two thirds of a length.
    for (const o of world.sharks) {
      if (o === this) continue;
      const sx = this.midX - o.midX, sy = this.midY - o.midY, gap = Math.hypot(sx, sy) || 1, near = 1 - gap / (0.7 * L);
      if (near > 0) { dx += (sx / gap) * near * 2; dy += (sy / gap) * near * 2; }
    }

    // 2. Turn. The rate has a ceiling (and a tightest radius at this speed) and may only change so fast, so the
    //    heading never snaps; it brakes into the wanted heading instead of overshooting it.
    const ceiling = Math.min(TURN_RATE * (1 + 0.2 * hot), Math.max(this.speed, 0.08 * L) / (radius * L));
    const urgency = Math.min(1, Math.hypot(dx, dy));
    let wantTurn = idleTurn;
    if (urgency > 0.001) {
      const off = wrapAngle(Math.atan2(dy, dx) - this.heading), size = Math.abs(off);
      // Dead astern either way round is as good: keep turning the way it already turns.
      const way = size > 2.9 && Math.abs(this.turn) > 0.05 ? Math.sign(this.turn) : Math.sign(off);
      wantTurn = idleTurn * (1 - urgency) + way * Math.min(ceiling, gain * size, Math.sqrt(2 * agility * size)) * urgency;
    }
    wantTurn = clamp(wantTurn, -ceiling, ceiling);
    this.turn += clamp(wantTurn - this.turn, -agility * dt, agility * dt);
    this.heading = wrapAngle(this.heading + this.turn * dt);

    // 3. Swim. The wanted speed sets the beat; the beat sets the speed the body settles at. Speeding up is quick
    //    (thrust), slowing down is slow (only drag), which gives the burst-then-glide of a real strike.
    const wantBeat = BEAT_IDLE + wantSpeed / STRIDE;
    this.beat += (wantBeat - this.beat) * ease(dt, wantBeat > this.beat ? 0.18 : 0.4);
    const settle = Math.max(0, this.beat - BEAT_IDLE) * STRIDE * L, push = (settle - this.speed) / (CRUISE * L);
    this.speed += (settle - this.speed) * ease(dt, push > 0 ? 0.55 : 1.7);
    this.speed *= 1 - Math.min(0.5, Math.abs(this.turn) * 0.08 * dt); // a hard turn scrubs a little speed
    this.x += Math.cos(this.heading) * this.speed * dt; this.y += Math.sin(this.heading) * this.speed * dt;
    this.phase = (this.phase + TAU * this.beat * dt) % TAU;
    // Tail swing: widest while accelerating, about a tenth of the body length each way; nearly still in a glide.
    const wantSwing = L * clamp(0.072 + 0.02 * hot + 0.04 * clamp(push, 0, 1) + 0.05 * clamp(push, -1, 0), 0.02, 0.125);
    this.swing += (wantSwing - this.swing) * ease(dt, 0.3);

    // 4. Tow the spine. The first segment lies along the heading; every joint behind follows the one ahead at a
    //    fixed distance, and is turned back if that would bend the body more than MAX_BEND.
    const px = this.px, py = this.py, seg = this.dot;
    px[0] = this.x; py[0] = this.y;
    let ux = -Math.cos(this.heading), uy = -Math.sin(this.heading); // unit vector down the body
    px[1] = px[0] + ux * seg; py[1] = py[0] + uy * seg;
    const bendCos = Math.cos(MAX_BEND), bendSin = Math.sin(MAX_BEND);
    for (let j = 2; j < JOINTS; j++) {
      let vx = px[j] - px[j - 1], vy = py[j] - py[j - 1];
      const len = Math.hypot(vx, vy) || 1; vx /= len; vy /= len;
      if (ux * vx + uy * vy < bendCos) {
        const side = ux * vy - uy * vx < 0 ? -1 : 1;
        vx = ux * bendCos - uy * bendSin * side; vy = uy * bendCos + ux * bendSin * side;
      }
      px[j] = px[j - 1] + vx * seg; py[j] = py[j - 1] + vy * seg;
      ux = vx; uy = vy;
    }

    // 5. Pectoral fins. Swept back at speed, spread in a glide; in a turn the inside fin swings forward and dips.
    const fast = clamp(this.speed / (BURST * L), 0, 1), coast = clamp(-push, 0, 1), k = ease(dt, 0.18);
    this.lean += (clamp(this.turn / 1.1, -1, 1) - this.lean) * k; // positive: turning to its right
    this.finL += (0.3 * fast - 0.22 * coast + 0.3 * this.lean - this.finL) * k;
    this.finR += (0.3 * fast - 0.22 * coast - 0.3 * this.lean - this.finR) * k;

    // 6. Night: it glows brighter with speed, and a dash leaves sparks along its flanks and tail.
    if (this.look === "night") {
      this.glow += (fast - this.glow) * ease(dt, 0.25);
      this.sparks.age(dt);
      const rate = 80 * clamp((this.speed / L - 0.28) / 0.45, 0, 1);
      if (rate > 0) {
        this.sparks.shed(dt, rate, (out) => {
          const j = 6 + Math.floor(this.random() * (JOINTS - 8)), a = j - 1, b = j + 1;
          const nx = py[a] - py[b], ny = px[b] - px[a], n = Math.hypot(nx, ny) || 1;
          const side = (this.random() * 2 - 1) * (SHARK_WIDTH[Math.min(j, SHARK_WIDTH.length - 1)] + 0.6) * seg;
          out[0] = px[j] + (nx / n) * side; out[1] = py[j] + (ny / n) * side; out[2] = seg * (0.3 + 0.3 * this.random());
        }, this.random);
      }
    }
  }

  /** Lay the swimming wave over the towed spine and take each joint's direction from the result. */
  private pose() {
    const { px, py, qx, qy, tx, ty } = this, last = JOINTS - 1;
    for (let j = 0; j < JOINTS; j++) {
      const a = Math.max(0, j - 1), b = Math.min(last, j + 1);
      const nx = -(py[a] - py[b]), ny = px[a] - px[b], n = Math.hypot(nx, ny) || 1;
      const w = (this.swing * ENVELOPE[j] * Math.sin(this.phase - WAVE_LAG[j])) / n;
      qx[j] = px[j] + nx * w; qy[j] = py[j] + ny * w;
    }
    for (let j = 0; j < JOINTS; j++) {
      const a = Math.max(0, j - 1), b = Math.min(last, j + 1);
      const ux = qx[a] - qx[b], uy = qy[a] - qy[b], n = Math.hypot(ux, uy) || 1;
      tx[j] = ux / n; ty[j] = uy / n; // points towards the nose
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    this.pose();
    const { qx, qy, tx, ty, dot, batches } = this, hinge = SHARK_FIN_HINGE;
    for (let l = 0; l < SHARK_LAYERS.length; l++) {
      const dots = SHARK_LAYERS[l].dots, batch = batches[l];
      batch.clear();
      for (let i = 0; i < dots.length; i += 5) {
        const j = dots[i], fin = dots[i + 4], r = dots[i + 3] * dot;
        let along = dots[i + 1], side = dots[i + 2];
        if (fin !== 0) {
          // A fin is rigid: it swings about its root by the sweep angle, and looks shorter when it dips in a turn.
          const sweep = fin < 0 ? this.finL : this.finR, c = Math.cos(sweep), s = Math.sin(sweep);
          const a = along, b = Math.abs(side) - hinge.side, dip = 1 - 0.25 * Math.max(0, fin * this.lean);
          along = a * c + b * s; side = fin * (hinge.side + (b * c - a * s) * dip);
        }
        batch.add(qx[j] - (tx[j] * along + ty[j] * side) * dot, qy[j] - (ty[j] * along - tx[j] * side) * dot, r);
      }
    }
    if (this.look === "day") {
      for (let l = 0; l < SHARK_LAYERS.length; l++) batches[l].fill(ctx, this.fills[l]);
      return;
    }
    // Night: the body lights up (halo, body, core, added up); the eyes stay dark; then the sparks.
    const sprite = glowSprite(this.night.body), level = this.glow;
    // A wide, faint light along the spine first, so the whole body glows and not only its dots.
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.07 + 0.05 * level;
    for (let j = 1; j < SHARK_WIDTH.length; j += 2) {
      const R = (SHARK_WIDTH[j] + 1.8) * dot * 1.5;
      ctx.drawImage(sprite, qx[j] - R, qy[j] - R, 2 * R, 2 * R);
    }
    ctx.globalAlpha = 1;
    for (let l = 0; l < SHARK_LAYERS.length; l++) {
      if (!SHARK_LAYERS[l].ink) batches[l].light(ctx, this.night, sprite, SHARK_LAYERS[l].a, level);
    }
    this.sparks.draw(ctx, sprite, this.centerX, this.centerY, this.reach);
    ctx.globalCompositeOperation = "source-over";
    for (let l = 0; l < SHARK_LAYERS.length; l++) {
      if (SHARK_LAYERS[l].ink) batches[l].fill(ctx, `hsla(230, 40%, 5%, ${SHARK_LAYERS[l].a})`);
    }
  }
}
