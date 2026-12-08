import { describe, expect, it } from "vitest";
import type { ChartNode } from "./flow-layout";
import { ringLayout, ringShares } from "./ring-layout";

const leaf = (id: string, value: number): ChartNode => ({ id, label: id, value });
const tree: ChartNode = {
  id: "all", label: "All", value: 11589, children: [
    { id: "assessed", label: "Assessed", value: 11195, children: [
      { id: "g-lc", label: "LC", value: 8741, children: [leaf("LC", 8741)] },
      { id: "g-nt", label: "NT", value: 935, children: [leaf("NT", 935)] },
      { id: "g-th", label: "Threatened", value: 1292, children: [leaf("VU", 693), leaf("EN", 395), leaf("CR", 204)] },
      { id: "g-lost", label: "Lost", value: 189, children: [leaf("EX", 165), leaf("PE", 18), leaf("EW", 5), leaf("PEW", 1)] },
      { id: "g-dd", label: "DD", value: 38, children: [leaf("DD", 38)] },
    ] },
    leaf("na", 394),
  ],
};
const TAU = Math.PI * 2;
const open = ["VU", "EN", "CR", "EX", "PE", "EW", "PEW"];
const sweep = (arcs: { a0: number; a1: number }[]) => arcs.reduce((s, a) => s + (a.a1 - a.a0), 0);

describe("ringLayout", () => {
  it("closes every ring at true scale and opened up", () => {
    for (const t of [0, 0.4, 1]) {
      const { arcs, depth } = ringLayout(tree, { open: t, openIds: open });
      expect(depth).toBe(3);
      for (let d = 1; d <= 3; d++) expect(sweep(arcs.filter((a) => a.depth === d))).toBeCloseTo(TAU, 9);
    }
  });

  it("keeps true proportions at zero, starting at twelve o'clock", () => {
    const { arcs } = ringLayout(tree, { open: 0, openIds: open });
    const outer = arcs.filter((a) => a.depth === 3);
    expect(outer[0].a0).toBeCloseTo(-Math.PI / 2, 9);
    for (const a of outer) expect((a.a1 - a.a0) / TAU).toBeCloseTo(a.node.value / 11589, 9);
  });

  it("gives the chosen leaves the open share at one, and widens slivers", () => {
    const { arcs } = ringLayout(tree, { open: 1, openIds: open, openShare: 0.75, minShare: 0.02 });
    const outer = arcs.filter((a) => a.depth === 3);
    expect(sweep(outer.filter((a) => open.includes(a.id))) / TAU).toBeCloseTo(0.75, 9);
    for (const a of outer) expect((a.a1 - a.a0) / TAU).toBeGreaterThanOrEqual(0.02 - 1e-9);
  });

  it("lets parents span exactly their children, in every ring", () => {
    const { arcs } = ringLayout(tree, { open: 0.6, openIds: open });
    const byId = new Map(arcs.map((a) => [a.id, a]));
    for (const a of arcs) {
      const kids = a.node.children ?? [];
      if (!kids.length) continue;
      expect(a.a0).toBeCloseTo(byId.get(kids[0].id)!.a0, 9);
      expect(a.a1).toBeCloseTo(byId.get(kids[kids.length - 1].id)!.a1, 9);
    }
    // The shallow leaf runs on as a full-depth ring of copies.
    expect(byId.get("na~2")!.depth).toBe(3);
  });
});

describe("ringShares", () => {
  it("adds up to one and respects the floor", () => {
    const { truth, opened } = ringShares([{ id: "a", value: 1000 }, { id: "b", value: 1 }, { id: "c", value: 1 }], { openIds: ["c"], openShare: 0.5, minShare: 0.05 });
    expect(truth.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 9);
    expect(opened.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 9);
    expect(opened[2]).toBeCloseTo(0.5, 9);
    expect(opened[1]).toBeCloseTo(0.05, 9);
  });
});
