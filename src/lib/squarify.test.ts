import { describe, expect, it } from "vitest";
import { squarify } from "./squarify";

const iucn = [8741, 935, 693, 395, 204, 165, 38, 18, 5, 1, 394].map((value, i) => ({ id: i, value }));
const rect = { x: 10, y: 20, w: 800, h: 460 };
const eps = 1e-6;

describe("squarify", () => {
  const out = squarify(iucn, rect);
  const total = iucn.reduce((s, v) => s + v.value, 0);

  it("gives every item an area proportional to its value", () => {
    expect(out).toHaveLength(iucn.length);
    for (const r of out) expect((r.w * r.h) / (rect.w * rect.h)).toBeCloseTo(r.value / total, 6);
  });

  it("stays inside the rectangle and fills it", () => {
    for (const r of out) {
      expect(r.x).toBeGreaterThanOrEqual(rect.x - eps);
      expect(r.y).toBeGreaterThanOrEqual(rect.y - eps);
      expect(r.x + r.w).toBeLessThanOrEqual(rect.x + rect.w + eps);
      expect(r.y + r.h).toBeLessThanOrEqual(rect.y + rect.h + eps);
    }
    expect(out.reduce((s, r) => s + r.w * r.h, 0)).toBeCloseTo(rect.w * rect.h, 4);
  });

  it("never overlaps two rectangles", () => {
    for (let a = 0; a < out.length; a++) {
      for (let b = a + 1; b < out.length; b++) {
        const p = out[a], q = out[b];
        const ox = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x);
        const oy = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y);
        expect(ox <= eps || oy <= eps).toBe(true);
      }
    }
  });

  it("keeps rooms close to square when the values allow it", () => {
    const even = squarify(Array.from({ length: 16 }, (_, i) => ({ i, value: 1 })), { x: 0, y: 0, w: 400, h: 400 });
    for (const r of even) expect(Math.max(r.w / r.h, r.h / r.w)).toBeLessThan(1.6);
    const big = out.find((r) => r.value === 8741)!;
    expect(Math.max(big.w / big.h, big.h / big.w)).toBeLessThan(3);
  });

  it("lays out largest first and drops what has no size", () => {
    expect(out[0].value).toBe(8741);
    expect(squarify([{ value: 0 }, { value: -2 }, { value: Number.NaN }], rect)).toEqual([]);
    expect(squarify([], rect)).toEqual([]);
    expect(squarify([{ value: 3 }], { x: 0, y: 0, w: 0, h: 10 })).toEqual([]);
    expect(squarify([{ value: 0 }, { value: 5 }], rect)).toEqual([{ value: 5, ...rect }]);
  });
});
