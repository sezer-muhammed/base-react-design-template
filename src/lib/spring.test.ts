import { describe, expect, it } from "vitest";
import { aimSpan, createSpan, stepSpan, stepSpring } from "./spring";

describe("stepSpring", () => {
  it("settles on the target without overshoot when critically damped", () => {
    const s = { x: 0, v: 0 };
    let max = 0;
    for (let i = 0; i < 240; i++) { stepSpring(s, 100, 1 / 60, 120, 1); max = Math.max(max, s.x); }
    expect(s.x).toBeCloseTo(100, 1);
    expect(max).toBeLessThanOrEqual(100.01);
  });

  it("stays stable over a very long frame", () => {
    const s = { x: 0, v: 0 };
    stepSpring(s, 50, 0.5, 400, 0.8);
    expect(Number.isFinite(s.x)).toBe(true);
    expect(Math.abs(s.x - 50)).toBeLessThan(10);
  });
});

describe("liquid span", () => {
  it("stretches on the way and gathers back to its own width", () => {
    const span = createSpan(0, 60);
    aimSpan(span, 120);
    let widest = 0, steps = 0, done = false;
    while (!done && steps < 600) { done = stepSpan(span, 120, 180, 1 / 60); widest = Math.max(widest, span.r.x - span.l.x); steps++; }
    expect(done).toBe(true);
    expect(widest).toBeGreaterThan(80);
    expect(span.l.x).toBe(120);
    expect(span.r.x).toBe(180);
  });

  it("leads with the left edge when moving left", () => {
    const span = createSpan(120, 180);
    aimSpan(span, 0);
    stepSpan(span, 0, 60, 1 / 60);
    stepSpan(span, 0, 60, 1 / 60);
    expect(120 - span.l.x).toBeGreaterThan(180 - span.r.x);
  });
});
