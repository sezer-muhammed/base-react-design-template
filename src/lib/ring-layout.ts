import { padTree, treeDepth, type ChartNode, type PaddedNode } from "./flow-layout";

/**
 * Angles for concentric rings of a tree (RingClock): depth 1 is the inner ring, the leaves the outer one,
 * clockwise from twelve o'clock. "Opening up" moves the ring away from true scale on purpose: chosen leaves
 * grow to a set share of the circle and slivers widen, so small parts can be read; say so beside the chart.
 */

export type RingArc = {
  node: PaddedNode;
  id: string;
  /** 1 for the inner ring … the tree's depth for the outer one. */
  depth: number;
  /** Start and end angle in radians; 0 is three o'clock, angles grow clockwise. */
  a0: number;
  a1: number;
  /** Ids from the root down to this node, itself included. */
  path: string[];
};

export type RingOptions = {
  /** 0 = true scale, 1 = fully opened up; values between ease from one to the other. */
  open?: number;
  /** Leaves (by id) to magnify when opened up. */
  openIds?: readonly string[];
  /** Share of the circle the chosen leaves take when fully opened up. Default 0.75. */
  openShare?: number;
  /** Least share of the circle any leaf takes when fully opened up. Default 0.02. */
  minShare?: number;
  /** Where the ring starts. Default -π/2, twelve o'clock. */
  start?: number;
};

/** Shares that add up to `total`, proportional to `values` but none under `min` (when the total allows). */
function sharesWithFloor(values: readonly number[], total: number, min: number): number[] {
  if (!values.length) return [];
  const floor = Math.min(min, total / values.length);
  const fixed = new Set<number>();
  for (let pass = 0; pass <= values.length; pass++) {
    const free = values.reduce((s, v, i) => (fixed.has(i) ? s : s + v), 0);
    const room = total - fixed.size * floor;
    let changed = false;
    values.forEach((v, i) => {
      if (!fixed.has(i) && (free > 0 ? (v / free) * room : room) < floor) { fixed.add(i); changed = true; }
    });
    if (!changed) {
      return values.map((v, i) => (fixed.has(i) ? floor : free > 0 ? (v / free) * room : room / (values.length - fixed.size)));
    }
  }
  return values.map(() => total / values.length);
}

/** Leaf shares of the circle at true scale and fully opened up. */
export function ringShares(leaves: readonly { id: string; origin?: string; value: number }[], options: RingOptions = {}) {
  const { openIds = [], openShare = 0.75, minShare = 0.02 } = options;
  const total = leaves.reduce((s, l) => s + Math.max(0, l.value), 0);
  const truth = leaves.map((l) => (total > 0 ? Math.max(0, l.value) / total : 1 / leaves.length));
  const chosen = leaves.map((l) => openIds.includes(l.id) || (l.origin !== undefined && openIds.includes(l.origin)));
  const inIdx = leaves.map((_, i) => i).filter((i) => chosen[i]), outIdx = leaves.map((_, i) => i).filter((i) => !chosen[i]);
  const inShare = inIdx.length && outIdx.length ? openShare : inIdx.length ? 1 : 0;
  const opened = new Array<number>(leaves.length).fill(0);
  sharesWithFloor(inIdx.map((i) => leaves[i].value), inShare, minShare).forEach((v, k) => (opened[inIdx[k]] = v));
  sharesWithFloor(outIdx.map((i) => leaves[i].value), 1 - inShare, minShare).forEach((v, k) => (opened[outIdx[k]] = v));
  return { truth, opened };
}

/** Every ring's arcs, inner ring first, for a tree at `open` (0 to 1). */
export function ringLayout(root: ChartNode, options: RingOptions = {}) {
  const { open = 0, start = -Math.PI / 2 } = options;
  const tree = padTree(root);
  const depth = treeDepth(tree);
  const leaves: { node: PaddedNode; path: string[] }[] = [];
  const walk = (node: PaddedNode, path: string[]) => {
    const p = [...path, node.id];
    if (node.children?.length) node.children.forEach((c) => walk(c, p));
    else leaves.push({ node, path: p });
  };
  walk(tree, []);
  const { truth, opened } = ringShares(leaves.map((l) => ({ id: l.node.id, origin: l.node.origin, value: l.node.value })), options);
  const t = Math.min(1, Math.max(0, open));
  const tau = Math.PI * 2;

  const arcs: RingArc[] = [];
  const span = new Map<string, [number, number]>();
  let a = start;
  leaves.forEach((l, i) => {
    const a0 = a;
    a += ((1 - t) * truth[i] + t * opened[i]) * tau;
    for (const id of l.path) {
      const s = span.get(id);
      span.set(id, s ? [s[0], a] : [a0, a]);
    }
  });
  const collect = (node: PaddedNode, level: number, path: string[]) => {
    const p = [...path, node.id];
    if (level > 0) {
      const [a0, a1] = span.get(node.id) ?? [start, start];
      arcs.push({ node, id: node.id, depth: level, a0, a1, path: p });
    }
    node.children?.forEach((c) => collect(c, level + 1, p));
  };
  collect(tree, 0, []);
  return { arcs: arcs.sort((x, y) => x.depth - y.depth), depth, tree };
}
