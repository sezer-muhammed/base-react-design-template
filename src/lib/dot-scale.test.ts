import { describe, expect, it } from "vitest";
import { dotGrid, dotsFor, dotUnit, logBins, logTicks } from "./dot-scale";

describe("logBins", () => {
  it("puts every positive value in exactly one half-octave bin", () => {
    const values = [1, 1.2, 1.5, 2, 3, 7.9, 64, 1000];
    const bins = logBins(values, 2);
    expect(bins.reduce((sum, b) => sum + b.count, 0)).toBe(values.length);
    for (const b of bins) expect(b.max / b.min).toBeCloseTo(Math.SQRT2, 10);
    for (const v of values) expect(bins.some((b) => v >= b.min && v < b.max)).toBe(true);
    expect(bins[0].min).toBeLessThanOrEqual(1);
    expect(bins[bins.length - 1].max).toBeGreaterThan(1000);
  });

  it("drops values that are not positive and finite", () => {
    expect(logBins([0, -3, Number.NaN, Number.POSITIVE_INFINITY])).toEqual([]);
    expect(logBins([0, 4]).reduce((sum, b) => sum + b.count, 0)).toBe(1);
  });
});

describe("dotUnit and dotsFor", () => {
  it("keeps the tallest stack within maxStack dots, with a round unit", () => {
    for (const peak of [1, 16, 17, 99, 160, 161, 999, 12_345, 2_000_000]) {
      const unit = dotUnit(peak, 16);
      expect(peak / unit).toBeLessThanOrEqual(16);
      expect(Number.isInteger(unit)).toBe(true);
    }
    expect(dotUnit(16, 16)).toBe(1);
    expect(dotUnit(17, 16)).toBe(2);
  });

  it("shows at least one dot for any count that is not zero", () => {
    expect(dotsFor(0, 50)).toBe(0);
    expect(dotsFor(1, 50)).toBe(1);
    expect(dotsFor(124, 50)).toBe(2);
  });
});

describe("logTicks and dotGrid", () => {
  it("returns the powers of ten in range", () => {
    expect(logTicks(3, 25_000)).toEqual([10, 100, 1000, 10_000]);
    expect(logTicks(1, 1000)).toEqual([1, 10, 100, 1000]);
    expect(logTicks(0, 10)).toEqual([]);
  });

  it("fits a grid of dots to the width", () => {
    expect(dotGrid(100, 64, 6.4)).toEqual({ columns: 10, rows: 10 });
    expect(dotGrid(5, 1, 6)).toEqual({ columns: 1, rows: 5 });
  });
});
