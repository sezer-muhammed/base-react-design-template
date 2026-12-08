/**
 * Dot pixel art: every pixel of a creature is one round dot, and the dot's size carries the shading (big dots
 * for the body, smaller ones at edges, fins, legs and wings), so a sprite reads rounded rather than flat.
 * - Day: every dot is a flat fill (one path and one fill() per layer of dots that share a style).
 * - Night: each dot gets a soft halo, a brighter body and a near-white core, all added up ("lighter"), so
 *   where dots crowd the light builds up. The halo is a sprite drawn once per colour and stamped with
 *   drawImage, which costs about what a plain dot does; shadowBlur per dot would cost many times more.
 */

const TAU = Math.PI * 2;
const SPRITE = 64; // px; the halo is stretched to each dot's size, and the soft gradient stays smooth at any scale

/** Night colours for a day hue (an HSL tuple such as "196, 90%, 44%"): its body light and its near-white core. */
export function nightHues(hue: string, lightness = 64) {
  const [h, s] = hue.split(",").map((v) => parseFloat(v));
  return { body: `${h}, ${Math.min(95, Math.max(60, s))}%, ${lightness}%`, core: `${h}, 100%, 92%` };
}

const sprites = new Map<string, HTMLCanvasElement>();

/** A soft round light in one colour: full at the centre, gone at the rim. Cached per colour. */
export function glowSprite(hue: string): HTMLCanvasElement {
  let sprite = sprites.get(hue);
  if (sprite) return sprite;
  sprite = document.createElement("canvas");
  sprite.width = sprite.height = SPRITE;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const half = SPRITE / 2, g = ctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0, `hsla(${hue}, 1)`);
    g.addColorStop(0.22, `hsla(${hue}, 0.55)`);
    g.addColorStop(0.5, `hsla(${hue}, 0.16)`);
    g.addColorStop(1, `hsla(${hue}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SPRITE, SPRITE);
  }
  sprites.set(hue, sprite);
  return sprite;
}

/** Dots that share one fill: the same tone and opacity, so one path and one fill() per layer. */
export type DotLayer = { ink: boolean; a: number; dots: Float32Array };

/** Group cells by (ink, opacity) into layers. Each cell's values are appended to its layer's dots. */
export function layersOf(cells: { ink: boolean; a: number; values: number[] }[]): DotLayer[] {
  const layers: { ink: boolean; a: number; values: number[] }[] = [];
  for (const cell of cells) {
    let layer = layers.find((l) => l.ink === cell.ink && l.a === cell.a);
    if (!layer) layers.push((layer = { ink: cell.ink, a: cell.a, values: [] }));
    layer.values.push(...cell.values);
  }
  return layers.map((l) => ({ ink: l.ink, a: l.a, dots: Float32Array.from(l.values) }));
}

/** One letter of a sprite drawing: "body" takes the creature's colour, "ink" is near black (eyes). */
export type DotInk = { tone: "body" | "ink"; r: number; a: number };

/**
 * A sprite drawn as rows of letters, one dot per letter ("." is empty). Returns layers of [x, y, r] triples in
 * dots from the sprite's centre (x right, y down), r as a share of one dot step.
 *
 *   spriteLayers(["..hHh..", ".hHHHh."], { H: { tone: "body", r: 0.48, a: 0.4 }, h: { tone: "body", r: 0.32, a: 0.46 } })
 */
export function spriteLayers(rows: readonly string[], inks: Readonly<Record<string, DotInk>>): DotLayer[] {
  return layersOf(
    rows.flatMap((row, y) => [...row].flatMap((ch, x) => {
      const k = inks[ch];
      return k ? [{ ink: k.tone === "ink", a: k.a, values: [x - (row.length - 1) / 2, y - rows.length / 2, k.r] }] : [];
    })),
  );
}

/** The dots of one layer for one frame (page px): filled flat by day, lit by night. */
export class DotBatch {
  private v = new Float32Array(3 * 64);
  n = 0; // dots

  clear() { this.n = 0; }

  add(x: number, y: number, r: number) {
    if (3 * this.n + 3 > this.v.length) { const v = new Float32Array(this.v.length * 2); v.set(this.v); this.v = v; }
    const i = 3 * this.n++;
    this.v[i] = x; this.v[i + 1] = y; this.v[i + 2] = r;
  }

  /** Add every dot to the current path, each at its radius times k, shifted by (dx, dy). */
  path(ctx: CanvasRenderingContext2D, k = 1, dx = 0, dy = 0) {
    const v = this.v;
    for (let i = 0; i < 3 * this.n; i += 3) {
      const r = v[i + 2] * k;
      if (r <= 0.05) continue;
      ctx.moveTo(v[i] + dx + r, v[i + 1] + dy);
      ctx.arc(v[i] + dx, v[i + 1] + dy, r, 0, TAU);
    }
  }

  /** Flat dots, each at its radius times k. */
  fill(ctx: CanvasRenderingContext2D, style: string, k = 1) {
    ctx.fillStyle = style;
    ctx.beginPath();
    this.path(ctx, k);
    ctx.fill();
  }

  /** A halo round every dot, `spread` times its radius, at the given strength (0…1). */
  halo(ctx: CanvasRenderingContext2D, sprite: CanvasImageSource, strength: number, spread: number) {
    const v = this.v;
    ctx.globalAlpha = Math.min(1, strength);
    for (let i = 0; i < 3 * this.n; i += 3) {
      const R = v[i + 2] * spread;
      ctx.drawImage(sprite, v[i] - R, v[i + 1] - R, 2 * R, 2 * R);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Night: halo, then the lit body, then the core, all added to what is there. Leaves "lighter" set.
   * halo = false skips the per-dot halo, for small creatures that draw one glow round the whole body instead.
   */
  light(ctx: CanvasRenderingContext2D, hues: { body: string; core: string }, sprite: CanvasImageSource, a: number, level: number, halo = true) {
    ctx.globalCompositeOperation = "lighter";
    if (halo) this.halo(ctx, sprite, (0.11 + 0.07 * level) * (a / 0.5), 4.4);
    this.fill(ctx, `hsla(${hues.body}, ${Math.min(1, a * (0.75 + 0.35 * level))})`);
    this.fill(ctx, `hsla(${hues.core}, ${0.22 + 0.2 * level})`, 0.45);
  }
}

/**
 * Sparks a creature sheds at night when it moves fast: specks of light that fade out where they were dropped.
 * They stay inside the creature's own canvas: a spark fades out before it reaches the edge.
 */
export class Sparks {
  private readonly v: Float32Array; // x, y, age, life, r
  private next = 0;
  private debt = 0;

  constructor(private readonly size = 48) { this.v = new Float32Array(5 * size); }

  /** Drop `rate` sparks a second for dt seconds; `at` picks a place and a radius for each. */
  shed(dt: number, rate: number, at: (out: number[]) => void, random: () => number) {
    this.debt += rate * dt;
    const spot = [0, 0, 0];
    while (this.debt >= 1) {
      this.debt -= 1;
      at(spot);
      const i = 5 * this.next;
      this.v[i] = spot[0]; this.v[i + 1] = spot[1]; this.v[i + 2] = 0; this.v[i + 3] = 0.45 + 0.5 * random(); this.v[i + 4] = spot[2];
      this.next = (this.next + 1) % this.size;
    }
  }

  age(dt: number) {
    for (let i = 0; i < this.v.length; i += 5) if (this.v[i + 3] > 0) this.v[i + 2] += dt;
  }

  /** Draw the live sparks; cx, cy and reach are the creature's canvas square. Assumes "lighter" is set. */
  draw(ctx: CanvasRenderingContext2D, sprite: CanvasImageSource, cx: number, cy: number, reach: number) {
    const v = this.v;
    for (let i = 0; i < v.length; i += 5) {
      const life = v[i + 3], t = v[i + 2] / life;
      if (life <= 0 || t >= 1) continue;
      const edge = Math.max(Math.abs(v[i] - cx), Math.abs(v[i + 1] - cy)), fade = Math.min(1, Math.max(0, (0.97 * reach - edge) / (0.2 * reach)));
      if (fade <= 0) continue;
      const R = v[i + 4] * (1.6 - 0.8 * t);
      ctx.globalAlpha = 0.75 * (1 - t) * (1 - t) * fade;
      ctx.drawImage(sprite, v[i] - R, v[i + 1] - R, 2 * R, 2 * R);
    }
    ctx.globalAlpha = 1;
  }
}

/** Small maths shared by packs. */
export { TAU };
export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const wrapAngle = (a: number) => a - TAU * Math.round(a / TAU);
export const smoothstep = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** How far a value eased with time constant tau gets towards its goal in dt seconds. */
export const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
