/**
 * Scales for dot charts (components/ui/dot-charts): one dot per so many items, a few hundred dots at most.
 * Pure functions, so they are easy to test and to reuse server-side.
 */

export type Bin = { min: number; max: number; count: number };

/**
 * Log-spaced bins over positive values: `perOctave` bins per doubling (2 = half an octave wide), from the
 * smallest value's bin to the largest's. Values that are not positive and finite are left out.
 */
export function logBins(values: readonly number[], perOctave = 2): Bin[] {
  const xs = values.filter((v) => Number.isFinite(v) && v > 0);
  if (!xs.length) return [];
  const lo = Math.floor(Math.log2(Math.min(...xs)) * perOctave), hi = Math.floor(Math.log2(Math.max(...xs)) * perOctave);
  const bins: Bin[] = [];
  for (let e = lo; e <= hi; e++) bins.push({ min: 2 ** (e / perOctave), max: 2 ** ((e + 1) / perOctave), count: 0 });
  for (const v of xs) {
    const i = Math.min(bins.length - 1, Math.max(0, Math.floor(Math.log2(v) * perOctave) - lo));
    bins[i].count++;
  }
  return bins;
}

const NICE = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];

/** How many items one dot stands for, so the tallest stack has at most `maxStack` dots: 1, 2, 5, 10, 20, 25, 50… */
export function dotUnit(peak: number, maxStack = 16): number {
  if (peak <= maxStack) return 1;
  for (let scale = 1; ; scale *= 1000) {
    for (const k of NICE) if (peak / (k * scale) <= maxStack) return k * scale;
  }
}

/** Dots to draw for a count at a unit: a count that is not zero always shows at least one dot. */
export function dotsFor(count: number, unit: number): number {
  return count > 0 ? Math.max(1, Math.round(count / unit)) : 0;
}

/** Powers of ten between min and max (inclusive), for the ticks of a log axis. */
export function logTicks(min: number, max: number): number[] {
  if (!(min > 0) || !(max >= min)) return [];
  const ticks: number[] = [];
  for (let e = Math.ceil(Math.log10(min) - 1e-9); e <= Math.floor(Math.log10(max) + 1e-9); e++) ticks.push(10 ** e);
  return ticks;
}

/** A grid of dots for a field `width` px wide: how many columns fit at `pitch`, and how many rows `total` needs. */
export function dotGrid(total: number, width: number, pitch: number) {
  const columns = Math.max(1, Math.floor(width / pitch));
  return { columns, rows: Math.ceil(total / columns) };
}

/**
 * Whole dots per group when one dot stands for `perDot` items, by the largest-remainder method: the dots add up
 * to round(total / perDot), so no group gains or loses more than a fraction of a dot to rounding. A group much
 * smaller than one dot can get none; show its exact count beside the chart.
 */
export function allocateDots(counts: readonly number[], perDot: number): number[] {
  const unit = perDot > 0 ? perDot : 1;
  const raw = counts.map((c) => Math.max(0, c) / unit), out = raw.map(Math.floor);
  let left = Math.round(raw.reduce((s, v) => s + v, 0)) - out.reduce((s, v) => s + v, 0);
  const order = raw.map((v, i) => i).sort((a, b) => raw[b] - out[b] - (raw[a] - out[a]) || counts[b] - counts[a]);
  for (const i of order) { if (left <= 0) break; out[i]++; left--; }
  return out;
}

/**
 * A waffle of `dots` filled column by column, bottom to top, for a field `width` px wide: columns near `pitch`
 * apart, then the pitch stretched (at most 1.3×) so the columns span the width.
 */
export function fieldGrid(dots: number, width: number, pitch: number) {
  const n = Math.max(1, dots);
  let columns = Math.max(1, Math.floor(width / pitch));
  const rows = Math.ceil(n / columns);
  columns = Math.ceil(n / rows);
  return { columns, rows, pitch: Math.min(width / columns, pitch * 1.3) };
}

/**
 * How far two same-colour dots of radius `r` have merged, 0 to 0.55 (the metaball spread), from the distance
 * between their centres: none at `pitch` × 0.9 or more, full when they nearly touch. It rises fast, so a neck
 * never lingers as a hairline.
 */
export function neckAmount(distance: number, r: number, pitch: number): number {
  const lim = r * 2 + pitch * 0.2, full = r * 2.1;
  if (distance >= lim || distance <= 0) return 0;
  return 0.55 * Math.min(1, (lim - distance) / (lim - full)) ** 0.6;
}
