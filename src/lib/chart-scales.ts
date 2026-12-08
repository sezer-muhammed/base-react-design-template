/**
 * Small, pure helpers shared by the charts in components/ui/charts: whole units that add up exactly, log
 * positions and step ratios, label spreading and honest share text. No DOM, so they are easy to test.
 */

/**
 * Whole units per group that add up to exactly `total` (100 tiles, 360 degrees…), by the largest-remainder
 * method: no group gains or loses more than one unit to rounding. Ties go to the larger count. Negative or
 * missing counts count as zero; with nothing to share, every group gets zero.
 */
export function allocateTotal(counts: readonly number[], total: number): number[] {
  const safe = counts.map((c) => (Number.isFinite(c) && c > 0 ? c : 0));
  const sum = safe.reduce((s, c) => s + c, 0);
  const units = Math.max(0, Math.round(total));
  if (!sum || !units) return safe.map(() => 0);
  const raw = safe.map((c) => (c / sum) * units), out = raw.map(Math.floor);
  let left = units - out.reduce((s, v) => s + v, 0);
  const order = raw.map((_, i) => i).sort((a, b) => raw[b] - out[b] - (raw[a] - out[a]) || safe[b] - safe[a]);
  for (const i of order) {
    if (left <= 0) break;
    out[i]++;
    left--;
  }
  return out;
}

/** A log10 scale from [min, max] onto [from, to]. Values at or below zero land on `from`. */
export function logScale(min: number, max: number, from: number, to: number) {
  const lo = Math.log10(Math.max(min, Number.MIN_VALUE)), hi = Math.log10(Math.max(max, min));
  const span = hi - lo || 1;
  return (value: number) => (value > 0 ? from + ((Math.log10(value) - lo) / span) * (to - from) : from);
}

/**
 * How one step compares with the one before: "×3.1" when it grows, "÷12" when it shrinks, "=" when equal.
 * One decimal under ten, whole numbers above. A step from or to zero has no ratio.
 */
export function stepRatio(before: number, after: number): string {
  if (!(before > 0) || !(after > 0)) return "";
  if (before === after) return "=";
  const factor = before > after ? before / after : after / before;
  const text = factor.toLocaleString("en-US", { maximumFractionDigits: factor < 10 ? 1 : 0 });
  return `${before > after ? "÷" : "×"}${text}`;
}

/**
 * Moves label centres apart so no two are closer than `gap`, keeping their order and staying inside
 * [min, max] when there is room. Each label ends as close to where it wanted to be as the gap allows.
 */
export function spreadLabels(wanted: readonly number[], gap: number, min = -Infinity, max = Infinity): number[] {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a] - wanted[b]);
  const ys = order.map((i) => wanted[i]);
  for (let pass = 0; pass < 200; pass++) {
    let moved = false;
    for (let i = 1; i < ys.length; i++) {
      const overlap = gap - (ys[i] - ys[i - 1]);
      if (overlap > 1e-6) {
        ys[i] += overlap / 2;
        ys[i - 1] -= overlap / 2;
        moved = true;
      }
    }
    if (!moved) break;
  }
  // Clamp into the box, pushing neighbours along so the gap still holds.
  if (ys.length && Number.isFinite(min)) {
    ys[0] = Math.max(ys[0], min);
    for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + gap);
  }
  if (ys.length && Number.isFinite(max) && ys[ys.length - 1] > max) {
    ys[ys.length - 1] = max;
    for (let i = ys.length - 2; i >= 0; i--) ys[i] = Math.min(ys[i], ys[i + 1] - gap);
  }
  const out = new Array<number>(wanted.length);
  order.forEach((index, k) => (out[index] = ys[k]));
  return out;
}

/**
 * A share as people say it: "11.5%" (one decimal under 10%, else whole, unless `digits` is given), "<0.1%"
 * for a sliver that would round to zero, "–" when there is no whole.
 */
export function formatShare(part: number, whole: number, digits?: number): string {
  if (!(whole > 0)) return "–";
  const ratio = part / whole;
  if (ratio > 0 && ratio < 0.001) return "<0.1%";
  const d = digits ?? (ratio < 0.1 ? 1 : 0);
  return `${(ratio * 100).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d })}%`;
}

/** Counts with thousands separators: 11,589. */
export const formatCount = (n: number) => Math.round(n).toLocaleString("en-US");
