/**
 * Ferro: one ferrofluid accent on a canvas. The simulation (sim.ts) steps at a fixed 1/120 s; the renderer
 * (render.ts) draws through the page's one shared WebGL2 context, or Canvas2D without it.
 *
 * Every accent on a page runs on ONE requestAnimationFrame loop. An accent pauses while it is off screen and
 * while the tab is hidden; with reduced motion it settles for `stillAt` seconds of simulated time and draws one
 * still frame. `destroy()` removes observers and listeners and gives its share of the context back.
 */

import { DT, FerroSim, type SimParams } from "./sim";
import { DEFAULT_LOOK, MAX_VIEW_PX, makeRenderer, parseColor, type LookParams, type Renderer, type ResolvedColors } from "./render";

export interface FerroOptions {
  canvas: HTMLCanvasElement;
  /** A short name for the stats panel ("dot field", "vessel"). */
  name?: string;
  sim?: Partial<SimParams>;
  look?: Partial<LookParams>;
  /** Device-pixel-ratio cap (default 2). */
  maxDpr?: number;
  /** Field resolution relative to CSS px (default 0.5: half resolution). */
  fieldScale?: number;
  renderer?: "auto" | "webgl2" | "canvas2d";
  seed?: number;
  capacity?: number;
  /** Pointer acts as a magnet: "attract" (default), "repel" (parts like water) or "none". */
  pointer?: "attract" | "repel" | "none";
  pointerRadius?: number;
  pointerStrength?: number;
  /** Called once per frame before stepping, with the sim time in seconds: script magnets here. */
  script?: (sim: FerroSim, t: number) => void;
  /** Called after the canvas size changes (lay out magnets and homes here). */
  layout?: (sim: FerroSim, w: number, h: number) => void;
  /** Reduced motion: true / false / "auto" (prefers-reduced-motion). Still frame after `stillAt` s of sim. */
  reducedMotion?: boolean | "auto";
  stillAt?: number;
  /** Measure GPU time with EXT_disjoint_timer_query_webgl2 (sampled every 8th frame). Off by default; `?ferro-gpu`
   *  in the page URL turns it on for every accent. */
  gpuTiming?: boolean;
}

export interface FrameStats { name: string; frames: number; cpuAvg: number; cpuP95: number; simAvg: number; gpu: number | null; renderer: string; beads: number; running: boolean }

/* ------------------------------------------------------------------ one loop for every accent */

const live = new Set<Ferro>();
let raf = 0;

function tick(now: number) {
  raf = 0;
  let any = false;
  for (const f of live) if (f.frame(now)) any = true;
  if (any) raf = requestAnimationFrame(tick);
}

function wakeLoop() {
  if (!raf) raf = requestAnimationFrame(tick);
}

/** Frame cost of every accent on the page (for the showroom's performance note and for measurement). */
export function ferroStats(): FrameStats[] {
  return [...live].map((f) => f.stats());
}

/** Reset every accent's frame-time history. */
export function resetFerroStats() {
  for (const f of live) f.resetStats();
}

if (typeof window !== "undefined") {
  (window as unknown as { __srtFerro?: unknown }).__srtFerro = { stats: ferroStats, reset: resetFerroStats };
}

export class Ferro {
  readonly sim: FerroSim;
  look: LookParams;
  readonly canvas: HTMLCanvasElement;
  readonly name: string;
  private r: Renderer;
  private out: CanvasRenderingContext2D;
  private colors!: ResolvedColors;
  private opts: FerroOptions;
  private last = 0; private acc = 0;
  private running = false; private visible = true; private onScreen = true; private destroyed = false;
  private still: boolean;
  private io?: IntersectionObserver; private ro?: ResizeObserver;
  private cpu: number[] = []; private simT: number[] = [];
  private listeners: [EventTarget, string, EventListener][] = [];
  private cssW = 0; private cssH = 0;

  constructor(opts: FerroOptions) {
    this.opts = opts;
    this.canvas = opts.canvas;
    this.name = opts.name ?? "ferro";
    this.sim = new FerroSim(opts.capacity ?? 1200, opts.sim, opts.seed ?? 1);
    this.look = { ...DEFAULT_LOOK, ...opts.look };
    const rm = opts.reducedMotion ?? "auto";
    this.still = rm === "auto" ? matchMedia("(prefers-reduced-motion: reduce)").matches : rm;
    const out = this.canvas.getContext("2d");
    if (!out) throw new Error("ferro: no 2d context");
    this.out = out;
    // GPU timing: opt-in per accent, or for every accent with ?ferro-gpu in the page URL (for measuring).
    const gpu = opts.gpuTiming ?? /[?&]ferro-gpu\b/.test(window.location.search);
    this.r = makeRenderer(out, opts.renderer ?? "auto", opts.fieldScale ?? 0.5, gpu);
    this.sim.pointer.mode = opts.pointer ?? "attract";
    this.sim.pointer.radius = opts.pointerRadius ?? 90;
    this.sim.pointer.strength = opts.pointerStrength ?? 1;
    this.resolveColors();
    this.measure();
    this.bind();
  }

  get renderer() { return this.r.kind; }
  get isStill() { return this.still; }

  private resolveColors() {
    const L = this.look, cat = new Float32Array(24), spec = new Float32Array(24);
    const css: string[] = [];
    for (let k = 0; k < 8; k++) {
      const c = parseColor(L.palette[k % L.palette.length], this.canvas);
      cat.set(c, k * 3); css.push(L.palette[k % L.palette.length]);
      spec.set(parseColor(L.spectrum[k % L.spectrum.length], this.canvas), k * 3);
    }
    this.colors = { cat, spec, ink: parseColor(L.ink, this.canvas), css };
  }

  setLook(p: Partial<LookParams>) {
    Object.assign(this.look, p);
    this.resolveColors();
    if (!this.running || this.still || !this.onScreen || !this.visible) this.render();
  }

  setSim(p: Partial<SimParams>) { Object.assign(this.sim.params, p); }

  /** Re-run the layout callback (new data); with reduced motion, settle again and redraw the still frame. */
  relayout() {
    this.opts.layout?.(this.sim, this.cssW, this.cssH);
    if (this.still) this.settle();
    else if (!this.running) this.render();
  }

  private measure() {
    const w = this.canvas.clientWidth || this.canvas.width, h = this.canvas.clientHeight || this.canvas.height;
    const dpr = Math.max(0.5, Math.min(this.opts.maxDpr ?? 2, window.devicePixelRatio || 1, MAX_VIEW_PX / Math.max(1, w), MAX_VIEW_PX / Math.max(1, h)));
    const changed = w !== this.cssW || h !== this.cssH;
    this.cssW = w; this.cssH = h;
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.r.resize(w, h, dpr);
    this.sim.setSize(w, h);
    if (changed) this.opts.layout?.(this.sim, w, h);
    return changed;
  }

  private on(t: EventTarget, type: string, fn: EventListener) {
    t.addEventListener(type, fn); this.listeners.push([t, type, fn]);
  }

  private bind() {
    this.ro = new ResizeObserver(() => {
      if (this.destroyed) return;
      const changed = this.measure();
      if (this.still && changed) this.settle();
      else if (!this.running || this.still || !this.onScreen) this.render();
    });
    this.ro.observe(this.canvas);
    this.io = new IntersectionObserver((es) => { this.onScreen = es[es.length - 1].isIntersecting; this.wake(); }, { rootMargin: "80px" });
    this.io.observe(this.canvas);
    this.on(document, "visibilitychange", () => { this.visible = !document.hidden; this.wake(); });
    if (this.sim.pointer.mode !== "none" && !this.still) {
      const at = (e: Event) => {
        const pe = e as PointerEvent, b = this.canvas.getBoundingClientRect();
        this.sim.pointer.x = pe.clientX - b.left; this.sim.pointer.y = pe.clientY - b.top; this.sim.pointer.active = true;
      };
      this.on(this.canvas, "pointermove", at); this.on(this.canvas, "pointerdown", at);
      this.on(this.canvas, "pointerleave", () => { this.sim.pointer.active = false; });
      this.on(this.canvas, "pointercancel", () => { this.sim.pointer.active = false; });
    }
  }

  private settle() {
    const T = this.opts.stillAt ?? 4, step = 1 / 30;
    for (let t = 0; t < T; t += step) { this.opts.script?.(this.sim, this.sim.time); this.sim.advance(step); }
    this.render();
  }

  /** Start the loop (or, with reduced motion, settle the sim and draw one still frame). */
  start() {
    if (this.destroyed) return this;
    live.add(this);
    if (this.still) { this.settle(); return this; }
    this.running = true; this.last = 0; this.wake();
    return this;
  }

  stop() { this.running = false; }

  private wake() {
    if (this.running && this.visible && this.onScreen && !this.destroyed) wakeLoop();
  }

  /** One frame of the shared loop; returns whether this accent wants the next one. */
  frame(now: number) {
    if (!this.running || !this.visible || !this.onScreen || this.destroyed) { this.last = 0; return false; }
    const t0 = performance.now();
    const dt = this.last ? Math.min(1 / 20, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.opts.script?.(this.sim, this.sim.time);
    this.acc += dt;
    let steps = 0;
    while (this.acc >= DT && steps < 6) { this.sim.step(); this.acc -= DT; steps++; }
    if (steps === 6) this.acc = 0;
    const t1 = performance.now();
    this.render();
    const t2 = performance.now();
    this.cpu.push(t2 - t0); this.simT.push(t1 - t0);
    if (this.cpu.length > 600) { this.cpu.shift(); this.simT.shift(); }
    return true;
  }

  /** Draw the current state once. */
  render() {
    if (this.destroyed) return;
    if (this.r.lost()) {
      // The shared context went away: carry on with the CPU renderer.
      this.r.destroy();
      this.r = makeRenderer(this.out, "canvas2d", 0.5, false);
      this.measure();
    }
    this.r.draw(this.sim, this.look, this.colors, this.sim.time);
  }

  stats(): FrameStats {
    const a = this.cpu.slice().sort((x, y) => x - y), n = a.length;
    const avg = n ? a.reduce((s, v) => s + v, 0) / n : 0;
    const sAvg = this.simT.length ? this.simT.reduce((s, v) => s + v, 0) / this.simT.length : 0;
    return {
      name: this.name, frames: n, cpuAvg: avg, cpuP95: n ? a[Math.min(n - 1, Math.floor(n * 0.95))] : 0, simAvg: sAvg,
      gpu: this.r.gpuMs(), renderer: this.r.kind, beads: this.sim.liveCount(), running: this.running && this.onScreen && this.visible,
    };
  }

  resetStats() { this.cpu = []; this.simT = []; }

  destroy() {
    if (this.destroyed) return;
    this.stop(); this.destroyed = true;
    live.delete(this);
    this.ro?.disconnect(); this.io?.disconnect();
    for (const [t, ty, fn] of this.listeners) t.removeEventListener(ty, fn);
    this.listeners = [];
    this.r.destroy();
  }
}
