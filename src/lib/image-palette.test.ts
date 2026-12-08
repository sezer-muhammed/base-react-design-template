import { describe, expect, it } from "vitest";
import { colorName, medianCutPalette, salientColors } from "./image-palette";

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

describe("colorName", () => {
  it("names greys and hues in plain words", () => {
    expect(colorName([12, 12, 12])).toBe("black");
    expect(colorName([185, 188, 192])).toBe("light grey");
    expect(colorName([40, 110, 220])).toBe("blue");
    expect(colorName([245, 215, 60])).toBe("yellow");
    expect(colorName([20, 40, 90])).toBe("deep blue");
  });
});

describe("salientColors", () => {
  it("keeps a small vivid colour over another near-identical grey", () => {
    const c = (rgb: [number, number, number], share: number) => ({ rgb, share });
    const out = salientColors([c([240, 240, 238], 0.5), c([225, 226, 224], 0.3), c([200, 200, 198], 0.15), c([235, 200, 40], 0.05)], 2);
    expect(out.map((x) => x.rgb)).toEqual([[240, 240, 238], [235, 200, 40]]);
  });

  it("never returns two colours closer than the minimum distance", () => {
    const c = (rgb: [number, number, number], share: number) => ({ rgb, share });
    expect(salientColors([c([10, 10, 10], 0.6), c([14, 12, 10], 0.4)], 5)).toHaveLength(1);
  });
});
