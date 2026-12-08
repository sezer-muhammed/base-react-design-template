"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useFerro } from "@/lib/ferro";
import { subscribeTheme } from "@/lib/theme";

/**
 * A calm field: what replaces dense dot grids and striped patterns. Slow, sparse, colour only as light.
 * - "ferro" (default): one ferrofluid drop held by a magnet. It leans and stretches toward the pointer and
 *   gathers back when the pointer leaves; behind it, two soft glows of light follow. (Ferrofluid engine:
 *   ink with white glints in light theme, graphite in dark.)
 * - "sparse": a sparse grid of large, quiet dots; only the ones near the pointer light up, softly.
 * - "pool": no pattern at all, a pool of light that follows the pointer with a lag under a frosted panel
 *   (put the panel's content in `children`).
 * Every variant pauses off screen and in a hidden tab and draws one still frame under reduced motion.
 */
export type CalmFieldVariant = "ferro" | "sparse" | "pool";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs `frame(t, still)` while `el` is on screen and the tab is visible; under reduced motion once per resize, still. */
function runCalmLoop(el: HTMLElement, frame: (t: number, still: boolean) => void) {
  if (reducedMotion()) {
    const ro = new ResizeObserver(() => frame(0, true));
    ro.observe(el);
    return () => ro.disconnect();
  }
  let raf = 0, onScreen = false;
  const tick = (t: number) => { frame(t, false); raf = requestAnimationFrame(tick); };
  const wake = () => { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(tick); };
  const sleep = () => { cancelAnimationFrame(raf); raf = 0; };
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); else sleep(); });
  io.observe(el);
  const vis = () => (document.hidden ? sleep() : wake());
  document.addEventListener("visibilitychange", vis);
  return () => { sleep(); io.disconnect(); document.removeEventListener("visibilitychange", vis); };
}

function usePointer(ref: React.RefObject<HTMLElement | null>) {
  const p = useRef({ x: 0, y: 0, on: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = p.current;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); st.x = e.clientX - r.left; st.y = e.clientY - r.top; st.on = true; };
    const leave = () => { st.on = false; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    return () => {
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave); el.removeEventListener("pointercancel", leave);
    };
  }, [ref]);
  return p;
}

type Body = { x: number; y: number; vx: number; vy: number; set: boolean };
const body = (): Body => ({ x: 0, y: 0, vx: 0, vy: 0, set: false });
function follow(o: Body, tx: number, ty: number, k: number, d: number, snap: boolean) {
  if (snap || !o.set) { o.x = tx; o.y = ty; o.vx = o.vy = 0; o.set = true; return; }
  o.vx = (o.vx + (tx - o.x) * k) * d; o.vy = (o.vy + (ty - o.y) * k) * d;
  o.x += o.vx; o.y += o.vy;
}

function FerroDrop({ height }: { height: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowA = useRef<HTMLSpanElement>(null);
  const glowB = useRef<HTMLSpanElement>(null);
  const glow = useRef({ a: body(), b: body() });

  useFerro(canvasRef, {
    name: "calm field drop",
    sim: { spacing: 6, viscosity: 7, tension: 0.95 },
    look: { dome: 20, intensity: 0.6, shadow: 0.5 },
    pointer: "attract",
    pointerRadius: 170,
    pointerStrength: 0.42,
    layout(sim, w, h) {
      sim.clear();
      const cap = Math.round(Math.min(150, Math.max(60, (h * 0.42) ** 2 / 12)));
      sim.addMagnet(w / 2, h / 2, cap, 1);
      sim.addBlob(w / 2, h / 2, cap);
    },
    script(sim, t) {
      // A slow, small sway, so the drop is alive without asking for attention.
      const m = sim.magnets[0], w = sim.width, h = sim.height;
      if (m) { m.x = w / 2 + Math.sin(t * 0.35) * 6; m.y = h / 2 + Math.sin(t * 0.5 + 1) * 3; }
      // The light behind the drop leans with the pointer.
      const p = sim.pointer, G = glow.current, on = p.active && p.k > 0.05;
      const dx = on ? (p.x - w / 2) * 0.18 : 0, dy = on ? (p.y - h / 2) * 0.12 : 0;
      follow(G.a, w / 2 - 12 + dx, h / 2 + 4 + dy, 0.03, 0.86, false);
      follow(G.b, w / 2 + 18 + dx * 1.3, h / 2 - 4 + dy * 1.3, 0.02, 0.88, false);
      if (glowA.current) glowA.current.style.transform = `translate(${G.a.x.toFixed(1)}px, ${G.a.y.toFixed(1)}px)`;
      if (glowB.current) glowB.current.style.transform = `translate(${G.b.x.toFixed(1)}px, ${G.b.y.toFixed(1)}px)`;
    },
    onReady(f) {
      // Still frame (reduced motion) and first paint: put the light where the drop rests.
      const w = f.sim.width, h = f.sim.height, G = glow.current;
      follow(G.a, w / 2 - 12, h / 2 + 4, 0, 0, true);
      follow(G.b, w / 2 + 18, h / 2 - 4, 0, 0, true);
      if (glowA.current) glowA.current.style.transform = `translate(${G.a.x}px, ${G.a.y}px)`;
      if (glowB.current) glowB.current.style.transform = `translate(${G.b.x}px, ${G.b.y}px)`;
    },
  });

  return (
    <div aria-hidden="true" className="lq-field" ref={boxRef} style={{ height }}>
      <span className="lq-ferro-glow" data-k="a" ref={glowA} />
      <span className="lq-ferro-glow" data-k="b" ref={glowB} />
      <canvas ref={canvasRef} />
    </div>
  );
}

function rgba(color: string, a: number) {
  const m = color.match(/[\d.]+/g);
  return m && m.length >= 3 ? `rgba(${m[0]},${m[1]},${m[2]},${a})` : color;
}

function SparseField({ height }: { height: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const p = usePointer(canvasRef);
  const st = useRef({ dots: [] as { x: number; y: number; v: number }[], w: 0, h: 0, dot: "rgb(92,92,92)", hue: "rgb(26,166,217)" });

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const read = () => {
      // Resolve through a property the browser normalises to rgb().
      cv.style.color = "var(--ds-gray-900)"; st.current.dot = getComputedStyle(cv).color;
      cv.style.color = "var(--ds-sky-700)"; st.current.hue = getComputedStyle(cv).color;
    };
    const fit = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), S = st.current;
      S.w = r.width; S.h = r.height;
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      cv.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gap = 36, cols = Math.max(3, Math.floor((S.w - 12) / gap) + 1), rows = Math.max(2, Math.floor((S.h - 12) / gap) + 1);
      const ox = (S.w - (cols - 1) * gap) / 2, oy = (S.h - (rows - 1) * gap) / 2;
      S.dots = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) S.dots.push({ x: ox + x * gap, y: oy + y * gap, v: 0 });
    };
    read(); fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const stop = subscribeTheme(read);
    const g = cv.getContext("2d"), S = st.current, P = p.current;
    const stopLoop = runCalmLoop(cv, (t, still) => {
      if (!g) return;
      g.clearRect(0, 0, S.w, S.h);
      for (const d of S.dots) {
        let target;
        if (still) target = 0.7 * Math.max(0, 1 - Math.hypot(d.x - S.w * 0.5, d.y - S.h * 0.5) / 70);
        else if (P.on) target = Math.max(0, 1 - Math.hypot(d.x - P.x, d.y - P.y) / 80);
        else target = 0.35 * Math.max(0, Math.sin(t * 0.0005 - d.x * 0.011 - d.y * 0.005)) ** 3;
        d.v = still ? target : d.v + (target - d.v) * 0.06;
        const r = 2.6 + d.v * 3;
        if (d.v > 0.02) {
          const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, r * 4);
          gr.addColorStop(0, rgba(S.hue, 0.38 * d.v));
          gr.addColorStop(1, rgba(S.hue, 0));
          g.fillStyle = gr;
          g.fillRect(d.x - r * 4, d.y - r * 4, r * 8, r * 8);
        }
        g.beginPath();
        g.arc(d.x, d.y, r, 0, Math.PI * 2);
        g.fillStyle = rgba(S.dot, 0.36 + d.v * 0.15);
        g.fill();
        if (d.v > 0.02) { g.fillStyle = rgba(S.hue, Math.min(0.9, d.v)); g.fill(); }
      }
    });
    return () => { ro.disconnect(); stop(); stopLoop(); };
  }, [p]);

  return (
    <div aria-hidden="true" className="lq-field" style={{ height }}>
      <canvas ref={canvasRef} />
    </div>
  );
}

function PoolOfLight({ children, height }: { children?: ReactNode; height: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const la = useRef<HTMLElement>(null);
  const lb = useRef<HTMLElement>(null);
  const p = usePointer(boxRef);
  const lights = useRef({ a: body(), b: body() });

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const L = lights.current, P = p.current;
    return runCalmLoop(box, (t, still) => {
      const w = box.clientWidth, h = box.clientHeight;
      let ax, ay, bx, by;
      if (still) { ax = w * 0.26; ay = h * 0.3; bx = w * 0.76; by = h * 0.72; }
      else if (P.on) { ax = P.x; ay = P.y; bx = P.x + 18; by = P.y + 10; }
      else {
        ax = w * (0.5 + 0.3 * Math.sin(t * 0.00023)); ay = h * (0.5 + 0.28 * Math.sin(t * 0.00031 + 1));
        bx = w * (0.5 + 0.3 * Math.sin(t * 0.00019 + 2.4)); by = h * (0.5 + 0.28 * Math.cos(t * 0.00027));
      }
      follow(L.a, ax, ay, 0.05, 0.8, still);
      follow(L.b, bx, by, 0.018, 0.86, still);
      if (la.current) la.current.style.transform = `translate(${(L.a.x - 60).toFixed(1)}px, ${(L.a.y - 60).toFixed(1)}px)`;
      if (lb.current) lb.current.style.transform = `translate(${(L.b.x - 70).toFixed(1)}px, ${(L.b.y - 70).toFixed(1)}px)`;
    });
  }, [p]);

  return (
    <div className="lq-pool" ref={boxRef} style={{ height }}>
      <div aria-hidden="true" className="lq-pool-light">
        <i className="lq-pool-a" ref={la} />
        <i className="lq-pool-b" ref={lb} />
      </div>
      {children ? <div className="lq-pool-panel frost border border-[var(--ds-gray-alpha-300)]">{children}</div> : null}
    </div>
  );
}

export function CalmField({
  children,
  className,
  height = 150,
  style,
  variant = "ferro",
}: {
  /** Pool only: the content of the frosted panel over the light (a drop zone, an empty state). */
  children?: ReactNode;
  className?: string;
  height?: number;
  style?: CSSProperties;
  variant?: CalmFieldVariant;
}) {
  return (
    <div className={cn("w-full", className)} style={style}>
      {variant === "sparse" ? <SparseField height={height} /> : variant === "pool" ? <PoolOfLight height={height}>{children}</PoolOfLight> : <FerroDrop height={height} />}
    </div>
  );
}
