/**
 * Small maths behind the data-display components (confusion matrix, dumbbell chart, gauge). Pure functions,
 * tested in data-display.test.ts.
 */

const clamp01 = (x: number) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));

/** Totals of a confusion matrix: rows are the actual class, columns the prediction. */
export function matrixStats(matrix: readonly (readonly number[])[]) {
  const rowTotals = matrix.map((row) => row.reduce((s, v) => s + Math.max(0, v || 0), 0));
  const total = rowTotals.reduce((s, v) => s + v, 0);
  const correct = matrix.reduce((s, row, r) => s + Math.max(0, row[r] || 0), 0);
  let max = 0;
  for (const row of matrix) for (const v of row) max = Math.max(max, v || 0);
  return { correct, max, mistakes: total - correct, rowTotals, total };
}

/** A cell's share of its row (0–1); 0 for an empty row. */
export function rowShare(matrix: readonly (readonly number[])[], r: number, c: number) {
  const total = matrix[r]?.reduce((s, v) => s + Math.max(0, v || 0), 0) ?? 0;
  return total > 0 ? clamp01((matrix[r][c] || 0) / total) : 0;
}

/**
 * The size of a dot that stands for a share: area grows with the share, so the diameter grows with its
 * square root, from `min` (a share of 0 still shows a speck) to `max`.
 */
export function shareDot(share: number, min = 5, max = 22) {
  return Math.round(min + (max - min) * Math.sqrt(clamp01(share)));
}

/**
 * How much ink a heat cell gets for a share (0–1 of full ink). The middle band (40–62 %) is skipped: there,
 * neither dark nor light text keeps 4.5:1 on the cell, so the scale jumps over it at a share of one half.
 */
export function inkLevel(share: number) {
  const k = clamp01(share);
  return k < 0.5 ? 0.05 + k * 0.7 : 0.62 + (k - 0.5) * 0.42;
}

/** True when text on a heat cell should be the page colour (light on dark ink) rather than ink. */
export const inkIsDark = (level: number) => level >= 0.6;

/** The biggest off-diagonal cell, or null when every case was called right. */
export function biggestMistake(matrix: readonly (readonly number[])[]) {
  let best: { r: number; c: number; value: number } | null = null;
  matrix.forEach((row, r) =>
    row.forEach((value, c) => {
      if (r !== c && value > 0 && (!best || value > best.value)) best = { c, r, value };
    }),
  );
  return best as { r: number; c: number; value: number } | null;
}

/** A round top for an axis that starts at zero: the smallest 1, 2, 2.5 or 5 × 10ⁿ step multiple ≥ max. */
export function niceScale(max: number, steps = 4) {
  if (!(max > 0)) return { max: 1, ticks: [0, 1] };
  const raw = max / steps;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw - 1e-9) ?? 10 * mag;
  const top = Math.ceil(max / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { max: top, ticks };
}

/** Where a value sits along an axis from 0 to `max`, as a fraction (0–1). */
export const along = (value: number, max: number) => (max > 0 ? clamp01(value / max) : 0);

/** A gauge value clamped to 0–100; NaN becomes 0. */
export const gaugeValue = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0);
