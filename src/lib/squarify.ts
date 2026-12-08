/**
 * Squarified treemap (Bruls, Huizing and van Wijk, 2000): lays items out in rows inside a rectangle, each
 * row as close to square as it can be, so areas stay comparable by eye. Pure, so it is easy to test.
 */

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Rectangles for `items`, each with an area proportional to its value, filling `rect` exactly. Items are laid
 * out largest first; items whose value is not a positive number are left out.
 */
export function squarify<T extends { value: number }>(items: readonly T[], rect: Rect): (T & Rect)[] {
  const kept = items.filter((item) => Number.isFinite(item.value) && item.value > 0);
  const total = kept.reduce((sum, item) => sum + item.value, 0);
  if (!total || rect.w <= 0 || rect.h <= 0) return [];
  const scale = (rect.w * rect.h) / total;
  const queue = kept.map((item) => ({ item, area: item.value * scale })).sort((a, b) => b.area - a.area);
  const out: (T & Rect)[] = [];
  let { x, y, w, h } = rect;

  // The worst aspect ratio in a row of these areas laid along a side of length `side`.
  const worst = (row: { area: number }[], side: number) => {
    const sum = row.reduce((s, q) => s + q.area, 0);
    let max = 0, min = Infinity;
    for (const q of row) { max = Math.max(max, q.area); min = Math.min(min, q.area); }
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
  };
  const lay = (row: { item: T; area: number }[], last: boolean) => {
    const sum = row.reduce((s, q) => s + q.area, 0);
    if (w >= h) {
      const cw = last ? w : sum / h;
      let yy = y;
      row.forEach((q, i) => {
        const hh = i === row.length - 1 ? y + h - yy : q.area / cw;
        out.push({ ...q.item, x, y: yy, w: cw, h: hh });
        yy += hh;
      });
      x += cw;
      w -= cw;
    } else {
      const ch = last ? h : sum / w;
      let xx = x;
      row.forEach((q, i) => {
        const ww = i === row.length - 1 ? x + w - xx : q.area / ch;
        out.push({ ...q.item, x: xx, y, w: ww, h: ch });
        xx += ww;
      });
      y += ch;
      h -= ch;
    }
  };

  let row: { item: T; area: number }[] = [];
  let i = 0;
  while (i < queue.length) {
    const side = Math.min(w, h), next = queue[i];
    if (!row.length || worst([...row, next], side) <= worst(row, side)) {
      row.push(next);
      i++;
    } else {
      lay(row, false);
      row = [];
    }
  }
  if (row.length) lay(row, true);
  return out;
}
