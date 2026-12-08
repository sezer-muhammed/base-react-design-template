/**
 * A whole split into parts, and parts into smaller parts: the tree behind the river (FlowRiver) and the ring
 * (RingClock) charts, and the river's layout. Pure, so it is easy to test.
 */

export type ChartNode = {
  id: string;
  label: string;
  /** A short code for tight spots ("CR"); the label is used when there is none. */
  code?: string;
  /** The count. A parent's value should be the sum of its children's. */
  value: number;
  /** A CSS colour or var(--token). Leave it out for parts of no known kind: they get a neutral fill. */
  color?: string;
  href?: string;
  children?: readonly ChartNode[];
};

/** A node of a padded tree: `passThrough` copies carry a shallow leaf down to the deepest level. */
export type PaddedNode = Omit<ChartNode, "children"> & { origin: string; passThrough: boolean; children?: readonly PaddedNode[] };

export function treeDepth(node: ChartNode): number {
  return node.children?.length ? 1 + Math.max(...node.children.map(treeDepth)) : 0;
}

/**
 * The tree with every leaf at the same depth: a leaf that stops early gets a chain of copies of itself
 * (ids `<id>~1`, `<id>~2`…, `origin` the leaf's own id), so it runs on as a straight band or a full ring.
 */
export function padTree(root: ChartNode, depth = treeDepth(root)): PaddedNode {
  const pad = (node: ChartNode, level: number, origin: string, passThrough: boolean, copy: number): PaddedNode => {
    if (node.children?.length) {
      return { ...node, origin, passThrough, children: node.children.map((c) => pad(c, level + 1, c.id, false, 0)) };
    }
    if (level >= depth) return { ...node, origin, passThrough, children: undefined };
    const next = { ...node, id: `${origin}~${copy + 1}` };
    return { ...node, origin, passThrough, children: [pad(next, level + 1, origin, true, copy + 1)] };
  };
  return pad(root, 0, root.id, false, 0);
}

export type FlowNodeBox = {
  node: PaddedNode;
  id: string;
  depth: number;
  /** Top and height in px. */
  y: number;
  h: number;
  /** Ids from the root down to this node, itself included. */
  path: string[];
  leaf: boolean;
};

export type FlowBand = {
  source: FlowNodeBox;
  target: FlowNodeBox;
  depth: number;
  /** Top of the band where it leaves the parent, and where it meets the child. */
  y0: number;
  y1: number;
  /** Thickness in px, at least `minBand`. */
  thickness: number;
};

export type FlowLayoutOptions = {
  /** Px per unit of value. */
  scale: number;
  /** Thinnest band and node, in px, so a count of one still shows. Default 2. */
  minBand?: number;
  /** Px between neighbouring leaves. Default 4. */
  leafGap?: number;
  /** Extra px where the leaves move to another top-level branch. Default 10. */
  branchGap?: number;
  /** Each leaf gets at least this much height, so its label sits level with its own band. Default 0. */
  labelSlot?: number;
  /** Y of the first leaf slot. Default 0. */
  top?: number;
};

/**
 * Lays out a tree as a river (a sankey of a hierarchy), one column per depth. Leaves are stacked top-down in
 * the last column, each in a slot at least `labelSlot` tall; every parent is centred on its children's span;
 * the bands leave a parent stacked in order, each as thick as its child's value.
 */
export function flowLayout(root: ChartNode, options: FlowLayoutOptions) {
  const { scale, minBand = 2, leafGap = 4, branchGap = 10, labelSlot = 0, top = 0 } = options;
  const tree = padTree(root);
  const depth = treeDepth(tree);
  const columns: FlowNodeBox[][] = Array.from({ length: depth + 1 }, () => []);
  const size = (v: number) => Math.max(minBand, v * scale);

  const boxes = new Map<string, FlowNodeBox>();
  const collect = (node: PaddedNode, level: number, path: string[]) => {
    const box: FlowNodeBox = { node, id: node.id, depth: level, y: 0, h: size(node.value), path: [...path, node.id], leaf: !node.children?.length };
    boxes.set(node.id, box);
    columns[level].push(box);
    node.children?.forEach((c) => collect(c, level + 1, box.path));
  };
  collect(tree, 0, []);

  // Leaves top-down, each in its slot; a little more room where the top-level branch changes.
  let y = top, branch: string | undefined;
  for (const leaf of columns[depth]) {
    const b = leaf.path[1];
    if (branch !== undefined && b !== branch) y += branchGap;
    branch = b;
    const slot = Math.max(leaf.h, labelSlot);
    leaf.y = y + (slot - leaf.h) / 2;
    y += slot + leafGap;
  }
  const bottom = columns[depth].length ? y - leafGap : top;

  // Parents centred on the span of their children.
  const place = (node: PaddedNode) => {
    const box = boxes.get(node.id)!;
    if (!node.children?.length) return;
    node.children.forEach(place);
    const first = boxes.get(node.children[0].id)!, last = boxes.get(node.children[node.children.length - 1].id)!;
    box.y = (first.y + last.y + last.h) / 2 - box.h / 2;
  };
  place(tree);

  const bands: FlowBand[] = [];
  const link = (node: PaddedNode) => {
    const parent = boxes.get(node.id)!;
    let offset = 0;
    node.children?.forEach((c) => {
      const child = boxes.get(c.id)!;
      bands.push({ source: parent, target: child, depth: parent.depth, y0: parent.y + offset, y1: child.y, thickness: size(c.value) });
      offset += c.value * scale;
      link(c);
    });
  };
  link(tree);

  return { tree, depth, columns, bands, height: bottom, boxes };
}

/** The leaves of a tree in order, left to right. */
export function treeLeaves<T extends ChartNode>(node: T): T[] {
  return node.children?.length ? (node.children as T[]).flatMap((c) => treeLeaves(c)) : [node];
}
