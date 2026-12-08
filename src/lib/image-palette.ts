/**
 * The main colours of a picture, read from its pixels with a small median cut: the box of pixels with the
 * most pixels times colour range is split again and again along its widest channel (at that channel's mean) until there are `count`
 * boxes, and each box gives its average colour
 * and its share of the pixels. Nearly transparent pixels are skipped. Ordered by share, largest first.
 */
export type PaletteColor = { rgb: [number, number, number]; share: number };

export function medianCutPalette(rgba: ArrayLike<number>, count = 5): PaletteColor[] {
  const pixels: [number, number, number][] = [];
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    pixels.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
  }
  if (pixels.length === 0 || count < 1) return [];

  const boxes: [number, number, number][][] = [pixels];
  while (boxes.length < count) {
    // Split the box with the most pixels times colour range, so a big flat wall stays whole while a box that
    // mixes sky, flowers and shadow keeps splitting; cut along its widest channel.
    let pick = -1;
    let widest: 0 | 1 | 2 = 0;
    let bestWeight = 0;
    for (let b = 0; b < boxes.length; b += 1) {
      const box = boxes[b];
      if (box.length < 2) continue;
      const span = channelSpans(box);
      const max = Math.max(...span);
      const weight = box.length * max;
      if (weight <= bestWeight) continue;
      bestWeight = weight;
      pick = b;
      widest = span.indexOf(max) as 0 | 1 | 2;
    }
    if (pick < 0) break;
    const box = boxes[pick].slice().sort((p, q) => p[widest] - q[widest]);
    // Cut at the channel's mean, so two clusters of colour land in different boxes; the median if that fails.
    const mean = box.reduce((sum, p) => sum + p[widest], 0) / box.length;
    let mid = box.findIndex((p) => p[widest] > mean);
    if (mid <= 0 || mid >= box.length) mid = box.length >> 1;
    boxes.splice(pick, 1, box.slice(0, mid), box.slice(mid));
  }

  return boxes
    .map((box) => ({
      rgb: [0, 1, 2].map((c) => Math.round(box.reduce((sum, p) => sum + p[c], 0) / box.length)) as [number, number, number],
      share: box.length / pixels.length,
    }))
    .sort((a, b) => b.share - a.share);
}

function channelSpans(box: [number, number, number][]): [number, number, number] {
  const lo = [255, 255, 255];
  const hi = [0, 0, 0];
  for (const p of box) {
    for (let c = 0; c < 3; c += 1) {
      if (p[c] < lo[c]) lo[c] = p[c];
      if (p[c] > hi[c]) hi[c] = p[c];
    }
  }
  return [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
}

export function rgbCss([r, g, b]: [number, number, number]): string {
  return `rgb(${r} ${g} ${b})`;
}

/** A plain colour word for a swatch, so the dots are never colour alone ("deep blue", "pale yellow"). */
export function colorName([r, g, b]: [number, number, number]): string {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (s < 0.14) {
    if (l < 0.16) return "black";
    if (l < 0.38) return "dark grey";
    if (l < 0.7) return "grey";
    if (l < 0.9) return "light grey";
    return "white";
  }
  let h = 0;
  const R = r / 255, G = g / 255, B = b / 255;
  if (max === R) h = ((G - B) / d) % 6;
  else if (max === G) h = (B - R) / d + 2;
  else h = (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  const hue =
    h < 15 ? "red" : h < 40 ? "orange" : h < 65 ? "yellow" : h < 160 ? "green" : h < 195 ? "teal" : h < 255 ? "blue" : h < 290 ? "violet" : h < 340 ? "pink" : "red";
  const tone = l < 0.3 ? "deep " : l > 0.72 ? "pale " : "";
  return `${tone}${hue}`;
}

/**
 * Picks `count` colours a person would name when describing the picture: the largest colour first, then,
 * greedily, the colour that is most present and most vivid and is clearly different from those already
 * picked. A small yellow or a patch of sky wins over a fifth shade of grey wall.
 */
export function salientColors(candidates: PaletteColor[], count = 5, minDistance = 56): PaletteColor[] {
  if (candidates.length === 0 || count < 1) return [];
  const sorted = candidates.slice().sort((a, b) => b.share - a.share);
  const picked: PaletteColor[] = [sorted[0]];
  const rest = sorted.slice(1);
  while (picked.length < count && rest.length > 0) {
    let best = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < rest.length; i += 1) {
      const c = rest[i];
      const near = Math.min(...picked.map((p) => distance(p.rgb, c.rgb)));
      if (near < minDistance) continue;
      const score = Math.sqrt(c.share) * (0.35 + saturation(c.rgb)) * Math.min(1, near / 120);
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best < 0) break;
    picked.push(rest.splice(best, 1)[0]);
  }
  return picked.sort((a, b) => b.share - a.share);
}

function distance(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function saturation([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}
