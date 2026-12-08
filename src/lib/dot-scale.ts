/**
 * Scales for dot charts (components/ui/dot-charts): one dot per item, or one dot per so many items.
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
