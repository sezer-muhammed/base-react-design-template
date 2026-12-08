import { describe, expect, it } from "vitest";
import { GATHERING_DOT_COUNT, gatheringDotTarget } from "./gathering-dots";

const all = (state: "empty" | "loading" | "error", t = 0) =>
  Array.from({ length: GATHERING_DOT_COUNT }, (_, i) => gatheringDotTarget(state, i, t));

describe("gatheringDotTarget", () => {
  it("keeps every dot inside the 120 × 64 box in every state and at any time", () => {
    for (const state of ["empty", "loading", "error"] as const) {
      for (const t of [0, 1234, 98765]) {
        for (const [x, y] of all(state, t)) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(120);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(64);
        }
      }
    }
  });

  it("gathers the dots on a ring of radius 20 while loading", () => {
    for (const [x, y] of all("loading", 500)) expect(Math.hypot(x - 60, y - 32)).toBeCloseTo(20, 6);
  });

  it("turns the ring over time", () => {
    expect(gatheringDotTarget("loading", 0, 0)).not.toEqual(gatheringDotTarget("loading", 0, 1000));
  });

  it("lets the dots fall low on an error", () => {
    for (const [, y] of all("error")) expect(y).toBeGreaterThanOrEqual(50);
  });
});
