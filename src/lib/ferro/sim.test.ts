import { describe, expect, it } from "vitest";
import { FerroSim, glyphCells, rng, showGlyphs } from "./sim";

describe("rng", () => {
  it("is deterministic per seed", () => {
    const a = rng(7), b = rng(7), c = rng(8);
    const xs = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(xs);
    expect(c()).not.toBe(xs[0]);
    for (const x of xs) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
  });
});

describe("FerroSim", () => {
  it("fills a magnet to its capacity and keeps the blob round and in place", () => {
    const sim = new FerroSim(400, { spacing: 6 }, 3);
    sim.setSize(300, 200);
    sim.addMagnet(150, 100, 40);
    sim.addBlob(60, 60, 40);
    sim.advance(4);
    const m = sim.magnets[0];
    expect(m.count).toBe(40);
    let cx = 0, cy = 0, n = 0;
    for (let i = 0; i < sim.n; i++) if (sim.alive[i]) { cx += sim.x[i]; cy += sim.y[i]; n++; }
    expect(Math.hypot(cx / n - 150, cy / n - 100)).toBeLessThan(6);
    for (let i = 0; i < sim.n; i++) expect(Number.isFinite(sim.x[i]) && Number.isFinite(sim.y[i])).toBe(true);
  });

  it("conserves mass between the pool and the magnets", () => {
    const sim = new FerroSim(600, { spacing: 5, gravity: 500 }, 1);
    sim.setSize(240, 200);
    sim.reservoir = { y: 160, cat: 0, stored: 200, spikes: 0, spikeSpacing: 12, spikeHeight: 6, spikeFromMagnets: 0, ripple: 0 };
    const m = sim.addMagnet(120, 70, 50, 1);
    const total = () => sim.liveCount() + sim.reservoir!.stored;
    expect(total()).toBe(200);
    sim.advance(3);
    expect(total()).toBe(200);
    expect(m.count).toBeGreaterThan(30);
    m.on = 0;
    sim.advance(6);
    expect(total()).toBe(200);
    expect(sim.reservoir!.stored).toBeGreaterThan(150);
  });

  it("brings beads with a home back to it", () => {
    const sim = new FerroSim(10, { spacing: 8 }, 1);
    sim.setSize(200, 100);
    const b = sim.add(10, 10, 1);
    sim.hasHome[b] = 1; sim.hx[b] = 120; sim.hy[b] = 60;
    sim.advance(3);
    expect(Math.hypot(sim.x[b] - 120, sim.y[b] - 60)).toBeLessThan(1.5);
  });
});

describe("glyphs", () => {
  it("lays out lit cells for text in the 5×7 font", () => {
    const g = glyphCells("10");
    expect(g.rows).toBe(7);
    expect(g.cols).toBe(11);
    expect(g.cells.length).toBe(10 + 16);
  });

  it("re-uses magnets by position so fluid flows between glyphs", () => {
    const sim = new FerroSim(10, {}, 1);
    showGlyphs(sim, "1", { x: 0, y: 0, w: 50, h: 70 }, 5);
    const first = sim.magnets.length;
    showGlyphs(sim, "7", { x: 0, y: 0, w: 50, h: 70 }, 5);
    expect(sim.magnets.length).toBeLessThan(first + glyphCells("7").cells.length);
    expect(sim.magnets.filter((m) => m.on === 1).length).toBe(glyphCells("7").cells.length);
  });
});
