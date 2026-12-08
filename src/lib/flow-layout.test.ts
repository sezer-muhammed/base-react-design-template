import { describe, expect, it } from "vitest";
import { flowLayout, padTree, treeDepth, treeLeaves, type ChartNode } from "./flow-layout";

const leaf = (id: string, value: number): ChartNode => ({ id, label: id, value });
const tree: ChartNode = {
  id: "all", label: "All", value: 11589, children: [
    { id: "assessed", label: "Assessed", value: 11195, children: [
      { id: "g-lc", label: "LC", value: 8741, children: [leaf("LC", 8741)] },
      { id: "g-th", label: "Threatened", value: 1292, children: [leaf("VU", 693), leaf("EN", 395), leaf("CR", 204)] },
      { id: "g-lost", label: "Lost", value: 1162, children: [leaf("EX", 1000), leaf("PEW", 1), leaf("NT", 161)] },
    ] },
    leaf("na", 394),
  ],
};

describe("padTree", () => {
  it("carries shallow leaves down to the deepest level", () => {
    expect(treeDepth(tree)).toBe(3);
    const padded = padTree(tree);
    const leaves = treeLeaves(padded);
    expect(leaves.map((l) => l.origin)).toEqual(["LC", "VU", "EN", "CR", "EX", "PEW", "NT", "na"]);
    const na = padded.children![1];
    expect(na.passThrough).toBe(false);
    expect(na.children![0].id).toBe("na~1");
    expect(na.children![0].children![0]).toMatchObject({ id: "na~2", origin: "na", passThrough: true, value: 394 });
    expect(leaves.every((l) => !l.children)).toBe(true);
  });
});

describe("flowLayout", () => {
  const scale = 380 / 11589;
  const layout = flowLayout(tree, { scale, minBand: 2, leafGap: 4, labelSlot: 24, top: 26 });

  it("makes one column per depth", () => {
    expect(layout.columns.map((c) => c.length)).toEqual([1, 2, 4, 8]);
  });

  it("keeps every node as tall as its value, and every band as thick as its child", () => {
    for (const col of layout.columns) for (const box of col) expect(box.h).toBeCloseTo(Math.max(2, box.node.value * scale), 6);
    for (const band of layout.bands) expect(band.thickness).toBeCloseTo(Math.max(2, band.target.node.value * scale), 6);
    // Conserved: the bands out of a parent add up to the parent (none here is under the minimum).
    const outOfAssessed = layout.bands.filter((b) => b.source.id === "assessed").reduce((s, b) => s + b.thickness, 0);
    expect(outOfAssessed).toBeCloseTo(layout.boxes.get("assessed")!.h, 6);
  });

  it("stacks the bands of a parent without gaps, in order", () => {
    const out = layout.bands.filter((b) => b.source.id === "g-th");
    expect(out[0].y0).toBeCloseTo(layout.boxes.get("g-th")!.y, 6);
    for (let i = 1; i < out.length; i++) expect(out[i].y0).toBeCloseTo(out[i - 1].y0 + out[i - 1].target.node.value * scale, 6);
  });

  it("never lets two leaves overlap, and gives each leaf its label slot", () => {
    const leaves = layout.columns[3];
    for (let i = 1; i < leaves.length; i++) expect(leaves[i].y).toBeGreaterThanOrEqual(leaves[i - 1].y + leaves[i - 1].h + 4 - 1e-6);
    expect(leaves[0].y).toBeGreaterThanOrEqual(26);
    expect(layout.height).toBeGreaterThan(leaves.length * 24);
  });

  it("draws the thinnest band at the minimum", () => {
    const pew = layout.bands.find((b) => b.target.id === "PEW")!;
    expect(pew.thickness).toBe(2);
    expect(layout.boxes.get("PEW")!.h).toBe(2);
  });

  it("centres a parent on its children", () => {
    const th = layout.boxes.get("g-th")!, vu = layout.boxes.get("VU")!, cr = layout.boxes.get("CR")!;
    expect(th.y + th.h / 2).toBeCloseTo((vu.y + cr.y + cr.h) / 2, 6);
    expect(layout.boxes.get("na~2")!.path).toEqual(["all", "na", "na~1", "na~2"]);
  });
});
