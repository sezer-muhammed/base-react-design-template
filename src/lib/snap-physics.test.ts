import { describe, expect, it } from "vitest";
import { isSettled, projectSnap, rubberBand, stepSpring, velocityFromSamples } from "./snap-physics";

describe("stepSpring", () => {
  it("settles on the target without running away", () => {
    let state = { v: 0, x: 0 };
    let peak = 0;
    for (let frame = 0; frame < 120; frame += 1) {
      state = stepSpring(state, 5, 1 / 60);
      peak = Math.max(peak, state.x);
    }
    expect(isSettled(state, 5)).toBe(true);
    // Calm: at most a small overshoot.
    expect(peak).toBeLessThan(5 * 1.06);
  });

  it("carries an initial velocity forward before turning back", () => {
    const next = stepSpring({ v: 20, x: 0 }, 0, 1 / 60);
    expect(next.x).toBeGreaterThan(0);
  });

  it("is the same whether stepped in one big frame or many small ones", () => {
    const big = stepSpring({ v: 0, x: 0 }, 1, 0.1);
    let small = { v: 0, x: 0 };
    for (let i = 0; i < 10; i += 1) small = stepSpring(small, 1, 0.01);
    expect(big.x).toBeCloseTo(small.x, 2);
  });
});

describe("projectSnap", () => {
  it("rounds a slow release to the nearest step", () => {
    expect(projectSnap(3.4, 0, 0, 20)).toBe(3);
    expect(projectSnap(3.6, 0, 0, 20)).toBe(4);
  });

  it("lets a flick travel further than where the finger left", () => {
    expect(projectSnap(3.2, 20, 0, 20)).toBe(6);
    expect(projectSnap(3.2, -20, 0, 20)).toBe(1);
    expect(projectSnap(3.2, -40, 0, 20)).toBe(0);
  });

  it("never lands outside the range", () => {
    expect(projectSnap(19, 200, 0, 20)).toBe(20);
    expect(projectSnap(-2, 0, 0, 20)).toBe(0);
  });
});

describe("rubberBand", () => {
  it("leaves positions inside the range alone", () => {
    expect(rubberBand(4, 0, 10)).toBe(4);
  });

  it("gives way less and less past the ends, never a whole step", () => {
    const one = rubberBand(-1, 0, 10);
    const ten = rubberBand(-10, 0, 10);
    expect(one).toBeLessThan(0);
    expect(ten).toBeLessThan(one);
    expect(ten).toBeGreaterThan(-1);
    expect(rubberBand(25, 0, 10)).toBeLessThan(11);
  });
});

describe("velocityFromSamples", () => {
  it("measures steps per second over the recent samples only", () => {
    const samples = [
      { t: 0, x: 0 },
      { t: 500, x: 0 },
      { t: 550, x: 1 },
      { t: 600, x: 2 },
    ];
    expect(velocityFromSamples(samples)).toBeCloseTo(20, 5);
  });

  it("is zero with too few samples", () => {
    expect(velocityFromSamples([{ t: 0, x: 1 }])).toBe(0);
  });
});
