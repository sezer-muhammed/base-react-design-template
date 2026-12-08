import type { Creature, Look, Pack, PackFactory, Pointer } from "./types";

/**
 * Runs a pack of creatures behind the page. Dependency-free and framework-free; LivingBackground (React) wraps it.
 * - Page space: the holder spans the whole page and every creature is its own small canvas placed in it, so the
 *   browser scrolls them with the content and no script keeps them in step with the scroll.
 * - One canvas per creature keeps frosted surfaces cheap: a frame only repaints the squares the creatures are in,
 *   so the browser re-blurs only the surfaces a creature is behind.
 * - Only creatures near the viewport are drawn. The pointer is kept in viewport px and turned into page px every
 *   frame, so it stays right while the page scrolls under it.
 * - Device pixel ratio is capped (2 by default). A hidden tab stops the loop; it resumes when shown.
 * - Reduced motion: the pack runs a few seconds unseen and is drawn once, still.
 * - Theme: look() is asked on start and setLook() on every theme change; every creature redraws at once.
 * - Budget: if a frame's script cost stays over budgetMs, quality steps down (pixel ratio 1, then half rate).
 */

export type LivingBackgroundOptions = {
  /** The look to start in; call setLook() on theme changes. */
  look: Look;
  /** Draw one still frame and never animate. Default: the reader's prefers-reduced-motion. */
  reducedMotion?: boolean;
  /** Highest device pixel ratio drawn at. */
  maxDpr?: number;
  /** Script time per frame (step + paint) to stay under, in ms, averaged. */
  budgetMs?: number;
  random?: () => number;
};

export type LivingBackgroundStats = {
  /** Frames measured, and script ms per frame (step + paint) as they ran. */
  frames: number; mean: number; p95: number; worst: number;
  /** Mean ms to simulate 1/60 s, and mean ms to paint one frame: their sum is the cost of a frame at 60 fps. */
  stepPer60: number; paint: number;
  creatures: number; canvases: number; drawn: number; dpr: number; quality: number;
};

export type LivingBackgroundController = {
  setLook(look: Look): void;
  /** Fit to the page again (the runtime also does this on resize and when the holder changes size). */
  refit(): void;
  /** Put every creature around a page point and hold still (if the pack supports it). */
  gather(x: number, y: number): boolean;
  /** Start moving again after gather(). */
  resume(): void;
  stats(): LivingBackgroundStats;
  resetStats(): void;
  stop(): void;
};

type Layer = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; side: number; x: number; y: number; shown: boolean; fresh: boolean };

const SAMPLE = 600;

export function startLivingBackground(holder: HTMLElement, factory: PackFactory, options: LivingBackgroundOptions): LivingBackgroundController {
  const reduce = options.reducedMotion ?? window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const maxDpr = options.maxDpr ?? 2, budget = options.budgetMs ?? 4;
  const root = getComputedStyle(document.documentElement);
  const pack: Pack = factory({
    token: (name) => root.getPropertyValue(`--ds-${name}-700-value`).trim() || "0, 0%, 50%",
    random: options.random ?? Math.random,
  });
  pack.setLook(options.look);

  const layers = new Map<Creature, Layer>();
  const pointer = { x: 0, y: 0, on: false }; // viewport px
  let viewHeight = 0, scrollY = window.scrollY, dpr = 1, quality = 0;
  let raf = 0, last = 0, running = false, held = false, odd = false, stopped = false;
  // Frame cost, script only: an average for the budget, and samples for stats().
  let ema = 0, over = 0, frames = 0, total = 0, worst = 0, drawn = 0, stepTime = 0, simulated = 0, paintTime = 0;
  const samples: number[] = [];

  const view = () => ({ top: scrollY, height: viewHeight });

  // One canvas per creature: a square big enough for it in any pose, centred on it.
  const syncLayers = () => {
    const creatures = pack.creatures;
    for (const [creature, layer] of layers) {
      if (creatures.includes(creature) && layer.canvas.width === Math.round(layer.side * dpr)) continue;
      layer.canvas.remove(); layers.delete(creature); // gone, or made for another pixel ratio
    }
    for (const creature of creatures) {
      if (layers.has(creature)) continue;
      const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
      if (!ctx) continue;
      const side = Math.ceil(creature.reach * 2);
      canvas.width = canvas.height = Math.round(side * dpr);
      canvas.style.inlineSize = canvas.style.blockSize = `${side}px`;
      canvas.style.zIndex = String(creature.z);
      canvas.style.visibility = "hidden";
      holder.appendChild(canvas);
      layers.set(creature, { canvas, ctx, side, x: NaN, y: NaN, shown: false, fresh: false });
    }
  };

  // Move each canvas to its creature and redraw it; creatures well outside the viewport are skipped.
  const paint = (all = false) => {
    const top = scrollY - viewHeight / 4, bottom = scrollY + viewHeight * 1.25;
    drawn = 0;
    for (const [creature, layer] of layers) {
      const show = all || (creature.centerY + creature.reach > top && creature.centerY - creature.reach < bottom);
      if (show !== layer.shown) { layer.canvas.style.visibility = show ? "visible" : "hidden"; layer.shown = show; layer.fresh = false; }
      if (!show || (creature.still && layer.fresh)) continue;
      // Whole px for the canvas, so its pixels land on the screen's; the exact position is in the drawing.
      const x = Math.round(creature.centerX - layer.side / 2), y = Math.round(creature.centerY - layer.side / 2);
      if (x !== layer.x || y !== layer.y) { layer.canvas.style.transform = `translate3d(${x}px, ${y}px, 0)`; layer.x = x; layer.y = y; }
      layer.ctx.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr); // draw in page px
      layer.ctx.clearRect(x, y, layer.side, layer.side);
      layer.ctx.globalCompositeOperation = "source-over";
      layer.ctx.globalAlpha = 1;
      creature.draw(layer.ctx);
      layer.fresh = true;
      drawn++;
    }
  };

  const repaint = () => { for (const layer of layers.values()) layer.fresh = false; paint(reduce || held); };

  // Reduced motion: one still frame, after a few seconds unseen so bodies are mid-stroke, not ruler straight.
  const still = () => {
    for (let i = 0; i < 40; i++) pack.step(0.1, view(), { x: 0, y: 0, on: false });
    repaint();
  };

  const fit = () => {
    if (stopped) return;
    viewHeight = window.innerHeight; scrollY = window.scrollY;
    dpr = Math.min(quality > 0 ? 1 : maxDpr, window.devicePixelRatio || 1);
    pack.resize(holder.clientWidth, holder.clientHeight, view());
    syncLayers();
    if (reduce) still(); else repaint(); // in the same task, so a new or resized canvas never shows blank
  };

  const record = (cost: number) => {
    frames++; total += cost; worst = Math.max(worst, cost);
    samples.push(cost); if (samples.length > SAMPLE) samples.shift();
    ema = ema ? ema * 0.95 + cost * 0.05 : cost;
    over = ema > budget ? over + 1 : 0;
    if (over > 90 && quality < 2) {
      quality++; over = 0; holder.dataset.quality = String(quality);
      if (quality === 1) fit(); // redraw at pixel ratio 1
    }
  };

  const frame = (t: number) => {
    raf = requestAnimationFrame(frame);
    const dt = last ? (t - last) / 1000 : 0;
    odd = !odd;
    if (quality >= 2 && odd) return; // half rate: the next frame steps the whole time
    last = t;
    const t0 = performance.now();
    const p: Pointer = { x: pointer.x + window.scrollX, y: pointer.y + scrollY, on: pointer.on };
    pack.step(dt, view(), p);
    const t1 = performance.now();
    paint();
    const t2 = performance.now();
    stepTime += t1 - t0; simulated += Math.min(dt, 0.1); paintTime += t2 - t1;
    record(t2 - t0);
  };

  const play = () => {
    if (running || reduce || held || stopped || document.hidden) return;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  };
  const pause = () => { running = false; cancelAnimationFrame(raf); };

  const onScroll = () => { scrollY = window.scrollY; if (reduce || held) paint(true); };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true;
  };
  const onLeave = () => { pointer.on = false; };
  const onVisibility = () => { if (document.hidden) pause(); else play(); };
  let fitTimer = 0;
  const onResize = () => { window.clearTimeout(fitTimer); fitTimer = window.setTimeout(fit, 150); };
  const observer = new ResizeObserver(onResize);

  fit();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  observer.observe(holder);
  if (!reduce) {
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    play();
  }

  return {
    setLook(look) { pack.setLook(look); repaint(); },
    refit: fit,
    gather(x, y) {
      if (!pack.gather) return false;
      pause(); held = true;
      pack.gather(x, y);
      repaint();
      return true;
    },
    resume() { if (!held) return; held = false; repaint(); play(); },
    stats() {
      const sorted = [...samples].sort((a, b) => a - b);
      return {
        frames, mean: total / Math.max(1, frames), p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0, worst,
        stepPer60: simulated ? stepTime / (simulated * 60) : 0, paint: paintTime / Math.max(1, frames),
        creatures: pack.creatures.length, canvases: layers.size, drawn, dpr, quality,
      };
    },
    resetStats() { frames = 0; total = 0; worst = 0; samples.length = 0; stepTime = 0; simulated = 0; paintTime = 0; },
    stop() {
      stopped = true;
      pause();
      window.clearTimeout(fitTimer);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const layer of layers.values()) layer.canvas.remove();
      layers.clear();
    },
  };
}
