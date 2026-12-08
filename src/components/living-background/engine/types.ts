/**
 * The contract between the living-background runtime (runtime.ts) and a pack of creatures (packs/*).
 * Everything is in page px: creatures live on the page, not on the screen, and scroll with the content.
 */

/** "day": flat dots. "night" (the dark theme): the same dots lit from within. */
export type Look = "day" | "night";

/** The reader's window on the page, in page px. */
export type View = { top: number; height: number };

/** The pointer in page px; `on` is false without a mouse or pen over the page. */
export type Pointer = { x: number; y: number; on: boolean };

/** What the runtime needs to draw one creature into its own canvas. */
export interface Creature {
  /** The centre of the square canvas the creature is drawn in (page px). */
  readonly centerX: number;
  readonly centerY: number;
  /** No dot the creature draws is ever further than this from its centre, in any pose (px). */
  readonly reach: number;
  /** Stacking among creatures: 0 walks the floor, 1 swims or flies, 2 above that. */
  readonly z: number;
  /** True when nothing about it changed since the last step, so its picture can be kept. */
  readonly still: boolean;
  /** Draw in page px (the runtime sets the transform). */
  draw(ctx: CanvasRenderingContext2D): void;
}

export interface Pack {
  /** Every creature, bottom layer first. May change after resize(). */
  readonly creatures: readonly Creature[];
  /** Fit to the page: its size and the reader's view. Called on load, resize, and route changes. */
  resize(width: number, height: number, view: View): void;
  setLook(look: Look): void;
  /** Advance by dt seconds. Packs sub-step internally so a slow frame moves like a fast one. */
  step(dt: number, view: View, pointer: Pointer): void;
  /** Optional: put every creature around a page point and hold the pose (contrast checks, demos). */
  gather?(x: number, y: number): void;
}

export type PackEnv = {
  /** A colour token as an HSL tuple, e.g. token("sky") reads --ds-sky-700-value: "196, 90%, 44%". */
  token(name: string): string;
  random(): number;
};

export type PackFactory = (env: PackEnv) => Pack;
