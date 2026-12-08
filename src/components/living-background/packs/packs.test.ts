import { describe, expect, it } from "vitest";
import { spriteLayers } from "../engine/dots";
import type { Pack, PackFactory } from "../engine/types";
import { seaPack } from "./sea";
import { skyPack } from "./sky";

// A seeded generator, so a failure replays the same way.
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

// A canvas context that only records the dots (arcs) drawn into it.
function recorder() {
  const arcs: { x: number; y: number; r: number }[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(target, key) {
      if (key === "arc") return (x: number, y: number, r: number) => arcs.push({ x, y, r });
      if (key in target) return target[key as string];
      return () => {};
    },
    set(target, key, value) { target[key as string] = value; return true; },
  });
  return { arcs, ctx: ctx as unknown as CanvasRenderingContext2D };
}

const token = (name: string) => ({ sky: "196, 90%, 44%", indigo: "245, 70%, 56%", teal: "173, 80%, 36%", red: "358, 75%, 59%", blue: "212, 100%, 48%", purple: "272, 51%, 54%", bronze: "36, 48%, 46%" })[name] ?? "0, 0%, 50%";

function run(factory: PackFactory, width: number, height: number, seconds: number) {
  const pack: Pack = factory({ token, random: seeded(42) });
  const view = { top: 0, height: 900 };
  pack.resize(width, height, view);
  for (let t = 0; t < seconds; t += 1 / 60) {
    // The pointer sweeps across the top of the page, so hunters and the hawk have something to chase.
    pack.step(1 / 60, view, { x: width * (0.5 + 0.4 * Math.sin(t)), y: 300 + 200 * Math.cos(t * 0.7), on: t % 20 < 12 });
  }
  return pack;
}

describe.each([
  ["sea", seaPack],
  ["sky", skyPack],
] as const)("%s pack", (_name, factory) => {
  it("keeps every creature on the page and every dot inside its canvas square", () => {
    for (const [width, height] of [[1440, 3200], [390, 2400]]) {
      const pack = run(factory, width, height, 40);
      expect(pack.creatures.length).toBeGreaterThan(2);
      for (const creature of pack.creatures) {
        const { centerX: x, centerY: y, reach } = creature;
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        expect(x).toBeGreaterThan(-reach * 2);
        expect(x).toBeLessThan(width + reach * 2);
        expect(y).toBeGreaterThan(-reach);
        expect(y).toBeLessThan(height + reach);
        const { arcs, ctx } = recorder();
        creature.draw(ctx);
        expect(arcs.length).toBeGreaterThan(0);
        for (const a of arcs) {
          expect(Math.abs(a.x - x) + a.r).toBeLessThanOrEqual(reach);
          expect(Math.abs(a.y - y) + a.r).toBeLessThanOrEqual(reach);
        }
      }
    }
  });

  it("can gather its creatures round a point", () => {
    const pack = run(factory, 1440, 3200, 2);
    pack.gather?.(700, 1500);
    const near = pack.creatures.filter((c) => Math.hypot(c.centerX - 700, c.centerY - 1500) < 400);
    expect(near.length).toBeGreaterThanOrEqual(3);
  });
});

describe("spriteLayers", () => {
  it("turns rows of letters into centred dots grouped by style", () => {
    const layers = spriteLayers([".H.", "hHh"], {
      H: { tone: "body", r: 0.5, a: 0.4 },
      h: { tone: "body", r: 0.3, a: 0.4 },
    });
    expect(layers).toHaveLength(1);
    const dots = Array.from(layers[0].dots);
    expect(dots.length / 3).toBe(4);
    // [x, y, r]: the top dot sits on the centre line, one row above the middle.
    expect(dots.slice(0, 3)).toEqual([0, -1, 0.5]);
  });
});
