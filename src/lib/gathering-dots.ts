/**
 * Where each of the eight "gathering dots" of a state panel wants to be, in a 120 × 64 px box, at time t (ms).
 * Empty: a loose line that drifts slowly. Loading: a ring of radius 20 that turns about once every 7 s.
 * Error: the dots have fallen into a ragged row near the bottom.
 */
export type GatheringState = "empty" | "loading" | "error";

export const GATHERING_DOT_COUNT = 8;

const EMPTY_X = [12, 26, 40, 54, 68, 82, 96, 110];
const ERROR_X = [14, 30, 44, 58, 71, 86, 98, 110];

export function gatheringDotTarget(state: GatheringState, i: number, t: number): [number, number] {
  if (state === "loading") {
    const a = (i / GATHERING_DOT_COUNT) * Math.PI * 2 + t * 0.0009;
    return [60 + Math.cos(a) * 20, 32 + Math.sin(a) * 20];
  }
  if (state === "error") return [ERROR_X[i], 56 - (i % 3) * 3];
  return [EMPTY_X[i], 30 + Math.sin(i * 1.9) * 12 + Math.sin(t * 0.0006 + i * 1.7) * 4];
}
