import { describe, expect, it } from "vitest";
import { edgeAura, medianCutPalette, toLight } from "./image-palette";

const px = (...colors: [number, number, number, number?][]) =>
  Uint8ClampedArray.from(colors.flatMap(([r, g, b, a = 255]) => [r, g, b, a]));

describe("medianCutPalette", () => {
  it("finds two flat colours with their shares, largest first", () => {
    const data = px(...Array(30).fill([250, 0, 0]), ...Array(10).fill([0, 0, 250]));
    const pal = medianCutPalette(data, 2);
    expect(pal).toHaveLength(2);
    expect(pal[0].rgb).toEqual([250, 0, 0]);
    expect(pal[0].share).toBeCloseTo(0.75);
    expect(pal[1].rgb).toEqual([0, 0, 250]);
  });

  it("skips transparent pixels and never splits a single colour", () => {
    const data = px([10, 20, 30], [10, 20, 30], [200, 200, 200, 0]);
    const pal = medianCutPalette(data, 5);
    expect(pal).toEqual([{ rgb: [10, 20, 30], share: 1 }]);
  });

  it("returns nothing for an empty picture", () => {
    expect(medianCutPalette(new Uint8ClampedArray(), 5)).toEqual([]);
  });

  it("shares add up to one", () => {
    const data = px(...Array.from({ length: 64 }, (_, i) => [i * 4, 255 - i * 4, (i * 37) % 256] as [number, number, number]));
    const total = medianCutPalette(data, 5).reduce((s, c) => s + c.share, 0);
    expect(total).toBeCloseTo(1);
  });
});

describe("edgeAura", () => {
  it("lights each edge with the colour found there", () => {
    // 10 x 10: left half blue sky, right half yellow.
    const w = 10, h = 10;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      const [r, g, b] = x < 5 ? [70, 150, 230] : [240, 200, 40];
      data.set([r, g, b, 255], i);
    }
    const aura = edgeAura(data, w, h);
    expect(aura).toHaveLength(8);
    const left = aura.find((a) => a.x === 0 && a.y === 50)!;
    const right = aura.find((a) => a.x === 100 && a.y === 50)!;
    expect(left.rgb[2]).toBeGreaterThan(left.rgb[0]);
    expect(right.rgb[0]).toBeGreaterThan(right.rgb[2]);
  });

  it("lights a white edge with the picture's most vivid colour", () => {
    // 10 x 10 white paper with a 3 x 3 orange mark in the middle.
    const w = 10, h = 10;
    const data = new Uint8ClampedArray(w * h * 4).fill(255);
    for (let y = 4; y < 7; y += 1) for (let x = 4; x < 7; x += 1) data.set([240, 120, 20, 255], (y * w + x) * 4);
    const corner = edgeAura(data, w, h).find((a) => a.x === 0 && a.y === 0)!;
    expect(corner.rgb[0]).toBeGreaterThan(corner.rgb[2] + 60);
  });

  it("returns nothing for a picture with no pixels", () => {
    expect(edgeAura(new Uint8ClampedArray(), 0, 0)).toEqual([]);
  });
});

describe("toLight", () => {
  it("keeps greys grey and holds lightness in the light range", () => {
    const [r, g, b] = toLight([10, 10, 10]);
    expect(r).toBe(g);
    expect(g).toBe(b);
    expect(r).toBeGreaterThanOrEqual(Math.round(0.42 * 255));
    const white = toLight([255, 255, 255]);
    expect(white[0]).toBeLessThanOrEqual(Math.round(0.68 * 255));
  });
});
