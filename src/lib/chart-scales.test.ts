import { describe, expect, it } from "vitest";
import { allocateTotal, formatCount, formatShare, logScale, spreadLabels, stepRatio } from "./chart-scales";

describe("allocateTotal", () => {
  it("adds up to exactly the total", () => {
    const iucn = [8741, 935, 693, 395, 204, 189, 38];
    const tiles = allocateTotal(iucn, 100);
    expect(tiles.reduce((s, v) => s + v, 0)).toBe(100);
    expect(tiles).toEqual([78, 8, 6, 4, 2, 2, 0]);
  });

  it("never moves a group more than one unit from its exact share", () => {
    const counts = [1, 2, 3, 5, 8, 13, 21, 34];
    const sum = counts.reduce((s, v) => s + v, 0);
    allocateTotal(counts, 50).forEach((v, i) => expect(Math.abs(v - (counts[i] / sum) * 50)).toBeLessThan(1));
  });

  it("gives ties to the larger count and handles empty input", () => {
    expect(allocateTotal([1, 1, 2], 3)).toEqual([1, 1, 1]);
    expect(allocateTotal([0, 0], 100)).toEqual([0, 0]);
    expect(allocateTotal([-4, Number.NaN, 4], 10)).toEqual([0, 0, 10]);
  });
});

describe("logScale", () => {
  it("maps decades evenly", () => {
    const x = logScale(1, 10000, 0, 400);
    expect(x(1)).toBe(0);
    expect(x(10)).toBeCloseTo(100);
    expect(x(10000)).toBeCloseTo(400);
    expect(x(0)).toBe(0);
  });
});

describe("stepRatio", () => {
  it("says how much a step shrinks or grows", () => {
    expect(stepRatio(8741, 935)).toBe("÷9.3");
    expect(stepRatio(5, 165)).toBe("×33");
    expect(stepRatio(204, 5)).toBe("÷41");
    expect(stepRatio(3, 3)).toBe("=");
    expect(stepRatio(0, 3)).toBe("");
  });
});

describe("spreadLabels", () => {
  it("keeps order and the minimum gap", () => {
    const ys = spreadLabels([10, 12, 11, 50], 8);
    const sorted = [...ys].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(8 - 1e-6);
    expect(ys[3]).toBe(50);
    expect(ys[0]).toBeLessThan(ys[2]);
    expect(ys[2]).toBeLessThan(ys[1]);
  });

  it("stays inside the box when there is room", () => {
    const ys = spreadLabels([0, 1, 2], 10, 0, 100);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(spreadLabels([98, 99, 100], 10, 0, 100).every((y) => y <= 100)).toBe(true);
  });
});

describe("formatShare and formatCount", () => {
  it("writes shares the way people say them", () => {
    expect(formatShare(1292, 11195)).toBe("12%");
    expect(formatShare(1292, 11195, 1)).toBe("11.5%");
    expect(formatShare(91, 11589)).toBe("0.8%");
    expect(formatShare(1, 11195)).toBe("<0.1%");
    expect(formatShare(1, 0)).toBe("–");
    expect(formatCount(11589)).toBe("11,589");
  });
});
