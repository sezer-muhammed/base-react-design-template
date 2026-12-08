import { describe, expect, it } from "vitest";
import { along, biggestMistake, gaugeValue, inkIsDark, inkLevel, matrixStats, niceScale, rowShare, shareDot } from "./data-display";

const CM = [
  [42, 4, 1],
  [6, 38, 3],
  [1, 5, 31],
];

describe("matrixStats", () => {
  it("counts right and wrong cases", () => {
    const s = matrixStats(CM);
    expect(s.total).toBe(131);
    expect(s.correct).toBe(111);
    expect(s.mistakes).toBe(20);
    expect(s.rowTotals).toEqual([47, 47, 37]);
    expect(s.max).toBe(42);
  });

  it("handles an empty matrix", () => {
    expect(matrixStats([])).toMatchObject({ correct: 0, mistakes: 0, total: 0 });
  });
});

describe("rowShare and shareDot", () => {
  it("is a share of the row", () => {
    expect(rowShare(CM, 1, 0)).toBeCloseTo(6 / 47);
    expect(rowShare([[0, 0]], 0, 1)).toBe(0);
  });

  it("grows the dot with the square root of the share", () => {
    expect(shareDot(0)).toBe(5);
    expect(shareDot(1)).toBe(22);
    expect(shareDot(0.25)).toBe(Math.round(5 + 17 * 0.5));
    expect(shareDot(Number.NaN)).toBe(5);
  });
});

describe("inkLevel", () => {
  it("rises with the share and skips the low-contrast middle band", () => {
    const levels = [0, 0.1, 0.3, 0.49, 0.5, 0.8, 1].map(inkLevel);
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeGreaterThan(levels[i - 1]);
    for (const l of levels) expect(l <= 0.4 || l >= 0.62).toBe(true);
    expect(inkIsDark(inkLevel(0.49))).toBe(false);
    expect(inkIsDark(inkLevel(0.5))).toBe(true);
  });
});

describe("biggestMistake", () => {
  it("finds the largest off-diagonal cell", () => {
    expect(biggestMistake(CM)).toEqual({ c: 0, r: 1, value: 6 });
    expect(biggestMistake([[3, 0], [0, 2]])).toBeNull();
  });
});

describe("niceScale", () => {
  it("rounds the top up to a friendly step", () => {
    expect(niceScale(35)).toEqual({ max: 40, ticks: [0, 10, 20, 30, 40] });
    expect(niceScale(0.7).max).toBeCloseTo(0.8);
    expect(niceScale(91)).toEqual({ max: 100, ticks: [0, 25, 50, 75, 100] });
    expect(niceScale(0)).toEqual({ max: 1, ticks: [0, 1] });
  });
});

describe("along and gaugeValue", () => {
  it("clamps", () => {
    expect(along(20, 40)).toBe(0.5);
    expect(along(50, 40)).toBe(1);
    expect(along(5, 0)).toBe(0);
    expect(gaugeValue(140)).toBe(100);
    expect(gaugeValue(Number.NaN)).toBe(0);
  });
});
