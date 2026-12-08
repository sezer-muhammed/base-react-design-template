import { clamp } from "../../engine/dots";
import type { Creature, Look, Pack, PackFactory, Pointer, View } from "../../engine/types";
import { Crab } from "./crab";
import { Shark, type Target } from "./shark";

/**
 * Sea pack: an aquarium seen from above, behind the page (ported from sezer.ai).
 * - Sharks swim on a towed spine, spread down the page, each with a home line it drifts back to, so every
 *   screenful has a few.
 * - Hunting: now and then one shark near the reader turns and dashes at the pointer.
 * - Frenzy: every minute or so the sharks near the reader speed up for some seconds, circle the pointer and strike
 *   two at a time, then calm down. Without a mouse they go for a bait point that drifts about mid-screen.
 * - Crabs potter about their own patch and raise their claws at a shark that noses in.
 * Delete this folder (and its line in ../index.ts) if a product does not use it.
 */

export type SeaMood = "calm" | "frenzy";

export class Sea implements Pack {
  mood: SeaMood = "calm";
  private sharks: Shark[] = [];
  private crabs: Crab[] = [];
  private look: Look = "day";
  private width = 0; private height = 0; private range = 0; private dot = 0; private screens = 0;
  private time = 0;
  private moodLeft: number; // seconds until the mood changes
  private readonly target: Target = { x: 0, y: 0, vx: 0, vy: 0 };
  private hadPointer = false;
  private sinceHunt = 9; // seconds since a shark last set off

  /** Hues are HSL tuples such as "196, 90%, 44%". */
  constructor(private readonly sharkHues: string[], private readonly crabHue: string, private readonly random: () => number = Math.random) {
    this.moodLeft = this.rand(22, 40);
  }

  private rand(a: number, b: number) { return a + this.random() * (b - a); }

  /**
   * Fit the sea to the page. Creatures that still fit keep swimming where they are; a longer page gets more of
   * them, a shorter one fewer, and a change between phone and desktop size starts over.
   */
  resize(width: number, height: number, view: View) {
    const viewHeight = view.height;
    if (width <= 0 || height <= 0 || viewHeight <= 0) return;
    const small = width < 700, dot = small ? 8 : 13;
    if (dot !== this.dot) { this.sharks = []; this.crabs = []; this.screens = 0; }
    this.width = width; this.height = height; this.dot = dot;
    this.range = clamp(0.6 * viewHeight, 300, 700);
    // How many creatures: by the page's length in screens. A small change (a phone's address bar sliding away,
    // an image loading) keeps the count, so no creature pops in or out for it.
    if (Math.abs(height / viewHeight - this.screens) > 0.3) this.screens = height / viewHeight;
    const screens = this.screens;

    const sharkCount = clamp(Math.round(screens * (small ? 1.5 : 2)), small ? 2 : 3, 10);
    this.sharks.length = Math.min(this.sharks.length, sharkCount);
    for (let i = this.sharks.length; i < sharkCount; i++) {
      this.sharks.push(new Shark(dot, this.sharkHues[i % this.sharkHues.length], this.random));
      this.sharks[i].next = this.rand(5, 12) + (i % 3) * 4;
      this.sharks[i].homeY = -1; // not placed yet
    }
    this.sharks.forEach((shark, i) => {
      const fresh = shark.homeY < 0;
      shark.homeY = (height * (i + 0.5)) / sharkCount;
      if (fresh || shark.y < -shark.length || shark.y > height + shark.length || shark.x < -2 * shark.length || shark.x > width + 2 * shark.length) {
        shark.place(this.rand(0.15, 0.85) * width, clamp(shark.homeY + this.rand(-0.3, 0.3) * this.range, 0, height), this.rand(-Math.PI, Math.PI));
      }
    });

    const crabDot = dot * 0.75, crabCount = clamp(Math.round(screens * 0.6), 1, 4);
    this.crabs.length = Math.min(this.crabs.length, crabCount);
    for (let i = this.crabs.length; i < crabCount; i++) this.crabs.push(new Crab(crabDot, this.crabHue, this.random));
    this.crabs.forEach((crab, i) => {
      const fresh = crab.homeY === 0;
      crab.homeX = width * (i % 2 === 0 ? 0.7 : 0.25);
      // The last crab sits low on the page, as on a one-screen page; the rest are spread out above it.
      crab.homeY = clamp(height * (crabCount === 1 ? 0.8 : (i + 0.75) / crabCount), 8 * crabDot, Math.max(8 * crabDot, height - 8 * crabDot));
      if (fresh || crab.y > height || crab.x > width) crab.place(crab.homeX, crab.homeY);
    });
    this.setLook(this.look);
  }

  /** Day or night for every creature. */
  setLook(look: Look) {
    this.look = look;
    for (const c of [...this.sharks, ...this.crabs]) c.look = look;
  }

  /** Start a frenzy now (it also starts by itself). */
  frenzy(seconds = this.rand(9, 14)) {
    this.mood = "frenzy"; this.moodLeft = seconds;
    for (const shark of this.sharks) shark.next = Math.min(shark.next, this.rand(0.4, 2.6));
  }

  /** The three nearest sharks side by side over a point, and the nearest crab under them. */
  gather(x: number, y: number) {
    const near = [...this.sharks].sort((a, b) => Math.abs(a.midY - y) - Math.abs(b.midY - y)).slice(0, 3);
    near.forEach((shark, k) => shark.place(x + shark.length / 2, y + (k - (near.length - 1) / 2) * 3.2 * shark.dot, 0));
    const crab = [...this.crabs].sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))[0];
    if (crab) crab.place(x, y);
  }

  /** Advance by dt seconds, in steps of a sixtieth of a second at most so slow frames move like fast ones. */
  step(dt: number, view: View, pointer: Pointer) {
    let left = Math.min(dt, 0.1);
    while (left > 1e-5) {
      const h = Math.min(left, 1 / 60);
      this.advance(h, view, pointer);
      left -= h;
    }
  }

  private advance(dt: number, view: View, pointer: Pointer) {
    this.time += dt;
    this.moodLeft -= dt;
    if (this.moodLeft <= 0) {
      if (this.mood === "calm") this.frenzy();
      else {
        this.mood = "calm"; this.moodLeft = this.rand(45, 85);
        for (const shark of this.sharks) shark.next = Math.max(shark.next, this.rand(6, 14));
      }
    }

    // The target: the pointer, or in a frenzy without one a bait point drifting about the middle of the screen.
    const frenzy = this.mood === "frenzy", middle = view.top + view.height / 2, t = this.target;
    let tx = pointer.x, ty = pointer.y, has = pointer.on;
    if (!has && frenzy) {
      tx = this.width * (0.5 + 0.24 * Math.sin(this.time * 0.61)); ty = middle + view.height * 0.22 * Math.sin(this.time * 0.83 + 1);
      has = true;
    }
    if (has) {
      // Its speed, smoothed, so a hunter can aim ahead of it. A target that has just appeared starts at rest.
      const k = 1 - Math.exp(-dt / 0.15);
      t.vx = this.hadPointer ? t.vx + ((tx - t.x) / dt - t.vx) * k : 0;
      t.vy = this.hadPointer ? t.vy + ((ty - t.y) / dt - t.vy) * k : 0;
      t.x = tx; t.y = ty;
    }
    this.hadPointer = has;

    // Who hunts. Only sharks near the reader take part; one at a time when calm, two in a frenzy.
    let hunters = 0;
    for (const shark of this.sharks) if (shark.hunting) hunters++;
    this.sinceHunt += dt;
    for (const shark of this.sharks) {
      const near = Math.abs(shark.midY - middle) < 1.1 * view.height;
      shark.arousal = frenzy && near ? 1 : 0;
      if (shark.mode !== "cruise" || !near) continue;
      shark.next -= dt;
      // The second hunter of a frenzy leaves a moment after the first, so the two do not arrive as one.
      if (has && shark.next <= 0 && hunters < (frenzy ? 2 : 1) && this.sinceHunt > 0.9) { shark.hunt(); hunters++; this.sinceHunt = 0; }
    }

    const world = { width: this.width, height: this.height, range: this.range, target: has ? t : null, sharks: this.sharks };
    for (const shark of this.sharks) shark.update(dt, world);
    for (const crab of this.crabs) {
      // The nearest shark nose is what a crab watches.
      let threat: Shark | null = null, nearest = Infinity;
      for (const shark of this.sharks) {
        const gap = Math.hypot(shark.x - crab.x, shark.y - crab.y);
        if (gap < nearest) { nearest = gap; threat = shark; }
      }
      crab.update(dt, { width: this.width, height: this.height, range: 0.5 * this.range, threat });
    }
  }

  /** Every creature, bottom layer first (crabs walk the floor, sharks swim over them). */
  get creatures(): Creature[] {
    return [...this.crabs, ...this.sharks];
  }
}

/** Sharks in the sky, indigo and teal tokens; the crab in red. */
export const seaPack: PackFactory = ({ token, random }) => new Sea(["sky", "indigo", "teal"].map(token), token("red"), random);
