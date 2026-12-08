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

function saturation([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

export type AuraLight = { x: number; y: number; rgb: [number, number, number] };

/** Where the aura's lights sit, in percent of the frame: the four corners and the middle of each side. */
const AURA_ANCHORS: [number, number][] = [
  [0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50],
];

/**
 * The light a picture would throw around its own edges, like a screen's ambient light. For each corner and
 * side it reads the pixels near that spot, takes the colour that is both present and vivid there, and lifts it
 * into a soft light: more saturated, never near-black or near-white, so a grey wall glows faintly grey and a
 * patch of sky glows blue. An edge that is only white or grey takes the picture's most vivid colour instead,
 * so a chart on white paper glows in the colours of its lines. `rgba` is a small `width` × `height` copy.
 */
export function edgeAura(rgba: ArrayLike<number>, width: number, height: number): AuraLight[] {
  if (width < 1 || height < 1 || rgba.length < width * height * 4) return [];
  // The picture's most vivid colour that covers a real part of it: the light for an edge that is only white
  // or grey (a chart on paper, a diagram), so a picture with any colour in it never glows plain grey.
  let vivid: [number, number, number] | null = null;
  let vividScore = 0;
  for (const c of medianCutPalette(rgba, 12)) {
    const sat = saturation(c.rgb);
    if (sat < 0.25 || c.share < 0.015) continue;
    const score = Math.sqrt(c.share) * sat;
    if (score > vividScore) {
      vividScore = score;
      vivid = c.rgb;
    }
  }
  const rw = Math.max(1, Math.round(width * 0.34));
  const rh = Math.max(1, Math.round(height * 0.34));
  return AURA_ANCHORS.map(([ax, ay]) => {
    const cx = Math.round((ax / 100) * (width - 1));
    const cy = Math.round((ay / 100) * (height - 1));
    const x0 = Math.max(0, Math.min(width - rw, cx - (rw >> 1)));
    const y0 = Math.max(0, Math.min(height - rh, cy - (rh >> 1)));
    const region: number[] = [];
    for (let y = y0; y < y0 + rh; y += 1) {
      for (let x = x0; x < x0 + rw; x += 1) {
        const i = (y * width + x) * 4;
        region.push(rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]);
      }
    }
    const candidates = medianCutPalette(region, 6);
    let pick = candidates[0];
    let best = -Infinity;
    for (const c of candidates) {
      const score = Math.sqrt(c.share) * (0.2 + saturation(c.rgb));
      if (score > best) {
        best = score;
        pick = c;
      }
    }
    const base = pick && (saturation(pick.rgb) >= 0.12 || !vivid) ? pick.rgb : vivid ?? [128, 128, 128];
    return { x: ax, y: ay, rgb: toLight(base) };
  });
}

/** Lifts a picture colour into light: more saturated, lightness held between 42% and 68%. */
export function toLight([r, g, b]: [number, number, number]): [number, number, number] {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B);
  let l = (max + min) / 2;
  const d = max - min;
  let s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  s = s < 0.06 ? s : Math.min(1, s * 1.4 + 0.08);
  l = Math.min(0.68, Math.max(0.42, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)];
}
