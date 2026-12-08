/** Small helpers behind LiveIndicator (components/ui/live-indicator.tsx). */

/** "updated 2 s ago" for a number of seconds; null (not measured yet) reads as just now. */
export function formatAgo(seconds: number | null) {
  if (seconds === null) return "updated just now";
  if (seconds < 1) return "updated just now";
  if (seconds < 60) return `updated ${seconds} s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `updated ${minutes} min ago`;
  return `updated ${Math.floor(minutes / 60)} h ago`;
}

/** A smooth path through points (x, y), as cubic curves with horizontal tangents. */
export function smoothPath(points: readonly (readonly [number, number])[]) {
  if (!points.length) return "";
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let k = 1; k < points.length; k++) {
    const [x0, y0] = points[k - 1];
    const [x1, y1] = points[k];
    const mx = (x0 + x1) / 2;
    d += ` C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}
