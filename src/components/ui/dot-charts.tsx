"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { allocateDots, dotsFor, dotUnit, fieldGrid, logTicks, neckAmount, type Bin } from "@/lib/dot-scale";
import { Ferro, FERRO_SPECTRUM, parseColor } from "@/lib/ferro";
import { currentTheme, subscribeTheme } from "@/lib/theme";

/**
 * Dot charts: every mark is a round dot, colour is the only fill, text stays neutral. One dot stands for a round
 * number of items, so a chart holds a few hundred generous dots, never thousands of specks.
 * - DotField: a total as a crowd, grouped and coloured by category. With motion="liquid" (the default) the dots
 *   pour in by group, drift on one slow wave, merge like drops where same-colour neighbours drift close, and part
 *   around the pointer. The liquid is the ferrofluid engine (lib/ferro: one bead per dot, data look, only
 *   same-colour drops fuse); without WebGL2, or for more than eight groups, the Canvas2D painter below draws it.
 * - DotHistogram: counts over a log scale as stacks of dots, with named items marked on it; the dots pour in.
 * With reduced motion, or motion="still", both are drawn at once and stay still.
 */

const formatCount = (n: number) => n.toLocaleString("en-US");
const listNames = (a: readonly string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True from the first time the element is on screen. */
function useFirstView<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); setSeen(true); }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen];
}

/** A CSS colour for canvas: var(--token) is read from the element's computed style. */
function resolveColor(el: Element, color: string) {
  const name = /^var\((--[\w-]+)\)$/.exec(color.trim())?.[1];
  return name ? getComputedStyle(el).getPropertyValue(name).trim() || "#888" : color;
}

export type DotFieldGroup = {
  label: string;
  count: number;
  /** A CSS colour or var(--token). Leave it out for items of no known kind: they get a soft muted fill. */
  color?: string;
};

export type DotMotion = "liquid" | "still";

type FieldDot = { g: number; bx: number; by: number; delay: number; x: number; y: number; on: boolean };

/** A metaball neck between two dots of radius r, `v` (0–0.55) of the way to merged. Same winding as arc(). */
function traceNeck(g: CanvasRenderingContext2D, p: FieldDot, q: FieldDot, r: number, v: number) {
  const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
  const u = d < 2 * r ? Math.acos(d / (2 * r)) : 0, a = Math.atan2(dy, dx), sp = (Math.PI / 2 - u) * v;
  const a1 = a + u + sp, a2 = a - u - sp, a3 = a + Math.PI - u - sp, a4 = a - Math.PI + u + sp;
  const p1x = p.x + Math.cos(a1) * r, p1y = p.y + Math.sin(a1) * r, p2x = p.x + Math.cos(a2) * r, p2y = p.y + Math.sin(a2) * r;
  const p3x = q.x + Math.cos(a3) * r, p3y = q.y + Math.sin(a3) * r, p4x = q.x + Math.cos(a4) * r, p4y = q.y + Math.sin(a4) * r;
  const hl = r * Math.min(v * 2.4, Math.hypot(p3x - p1x, p3y - p1y) / (2 * r)) * Math.min(1, d / r);
  const h = (x: number, y: number, ang: number) => [x + Math.cos(ang) * hl, y + Math.sin(ang) * hl] as const;
  const [h1x, h1y] = h(p1x, p1y, a1 - Math.PI / 2), [h2x, h2y] = h(p2x, p2y, a2 + Math.PI / 2);
  const [h3x, h3y] = h(p3x, p3y, a3 + Math.PI / 2), [h4x, h4y] = h(p4x, p4y, a4 - Math.PI / 2);
  g.moveTo(p2x, p2y);
  g.bezierCurveTo(h2x, h2y, h4x, h4y, p4x, p4y);
  g.lineTo(p3x, p3y);
  g.bezierCurveTo(h3x, h3y, h1x, h1y, p1x, p1y);
  g.closePath();
}

export function DotField({
  className,
  groups,
  label,
  motion = "liquid",
  perDot = "auto",
  pitch: fixedPitch,
  unitLabel = "items",
}: {
  className?: string;
  groups: readonly DotFieldGroup[];
  /** What the dots are, for screen readers: "Projects by status". */
  label: string;
  /** "liquid": pour in, slow drift, merging, pointer ripple. "still": drawn at once. Reduced motion is always still. */
  motion?: DotMotion;
  /** Items per dot. "auto" picks a round number for about 500 dots on wide screens and 260 on narrow ones. */
  perDot?: number | "auto";
  /** Px from one dot to the next. Default: 22 px, 18 px under 600 px wide. */
  pitch?: number;
  /** What one item is, plural, for the key: "Each dot is 10 projects". */
  unitLabel?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frameRef, seen] = useFirstView<HTMLDivElement>();
  const [key, setKey] = useState<{ per: number; dots: number; missing: string[] } | null>(null);
  const total = groups.reduce((sum, g) => sum + g.count, 0);
  // The effect keys on the groups' content, so a parent passing a new but equal array does not restart the pour.
  const groupsKey = JSON.stringify(groups);
  const groupsRef = useRef(groups);
  groupsRef.current = groups;

  useEffect(() => {
    const cv = canvasRef.current, g = cv?.getContext("2d"), groups = groupsRef.current;
    if (!cv || !g) return;
    const still = motion === "still" || prefersReducedMotion();
    let dots: FieldDot[] = [], pairs: number[] = [], fills: string[] = [];
    let W = 0, H = 0, pitch = 0, r = 0, raf = 0, onScreen = false, t0 = 0, lastWidth = -1;
    const ptr = { x: 0, y: 0, in: false, k: 0 };

    const colours = () => {
      fills = groups.map((grp) => resolveColor(cv, grp.color ?? "var(--ds-gray-700)"));
    };
    const layout = () => {
      const w = cv.clientWidth;
      if (!w) return;
      lastWidth = w;
      const narrow = w < 600, target = fixedPitch ?? (narrow ? 18 : 22);
      const per = perDot === "auto" ? dotUnit(total, narrow ? 260 : 500) : Math.max(1, perDot);
      const alloc = allocateDots(groups.map((grp) => grp.count), per), n = alloc.reduce((s, v) => s + v, 0);
      const grid = fieldGrid(n, w, target);
      pitch = grid.pitch; r = pitch * 0.35;
      const pad = Math.round(pitch * 0.6), x0 = (w - grid.columns * pitch) / 2 + pitch / 2, rows = grid.rows;
      W = w; H = rows * pitch + 2 * pad;
      dots = []; pairs = [];
      let i = 0;
      alloc.forEach((k, gi) => {
        for (let j = 0; j < k; j++, i++) {
          const c = Math.floor(i / rows), row = i % rows; // columns fill bottom-up, left to right, group by group
          dots.push({ g: gi, bx: x0 + c * pitch, by: pad + (rows - 1 - row) * pitch + pitch / 2, delay: (c / grid.columns) * 1400 + row * 22 + ((i * 37) % 11) * 14, x: 0, y: 0, on: false });
        }
      });
      for (let a = 0; a < n; a++) {
        for (const b of [a % rows < rows - 1 ? a + 1 : -1, a + rows]) if (b > 0 && b < n && dots[b].g === dots[a].g) pairs.push(a, b);
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = `${H}px`;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const missing = groups.filter((grp, gi) => grp.count > 0 && !alloc[gi]).map((grp) => grp.label);
      setKey((old) => (old && old.per === per && old.dots === n && old.missing.join() === missing.join() ? old : { per, dots: n, missing }));
    };

    // Positions at t ms after the pour began. Still: every dot in its slot.
    const place = (t: number, rest: boolean) => {
      const s = t / 1000, A = pitch * 0.16, k = (2 * Math.PI) / (pitch * 8); // one wave, 8 dots long
      ptr.k += ((ptr.in ? 1 : 0) - ptr.k) * 0.08;
      for (const p of dots) {
        if (rest) { p.x = p.bx; p.y = p.by; p.on = true; continue; }
        const e = Math.min(1, Math.max(0, (t - p.delay) / 1100));
        p.on = e > 0;
        if (!p.on) continue;
        const fall = 1 - (1 - e) ** 3, slosh = Math.sin(e * Math.PI * 2) * (1 - e) ** 2 * pitch * 0.25, amb = A * fall;
        let x = p.bx + amb * Math.sin(k * p.bx + k * 0.5 * p.by - s * 0.7);
        let y = -r * 2 + (p.by + r * 2) * fall - slosh + amb * 0.8 * Math.cos(k * 0.6 * p.bx - k * p.by - s * 0.55);
        if (ptr.k > 0.01) {
          const dx = x - ptr.x, dy = y - ptr.y, dd = Math.hypot(dx, dy), R = pitch * 4.2;
          if (dd < R && dd > 0.01) { const f = (1 - dd / R) ** 2 * pitch * 0.9 * ptr.k; x += (dx / dd) * f; y += (dy / dd) * f; }
        }
        p.x = x; p.y = y;
      }
    };
    const paint = (t: number, rest: boolean) => {
      place(t, rest);
      g.clearRect(0, 0, W, H);
      fills.forEach((fill, gi) => {
        g.beginPath();
        for (const p of dots) if (p.g === gi && p.on) { g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, Math.PI * 2); }
        if (!rest) {
          for (let i = 0; i < pairs.length; i += 2) {
            const p = dots[pairs[i]], q = dots[pairs[i + 1]];
            if (p.g !== gi || !p.on || !q.on) continue;
            const v = neckAmount(Math.hypot(q.x - p.x, q.y - p.y), r, pitch);
            if (v > 0) traceNeck(g, p, q, r, v);
          }
        }
        g.fillStyle = fill;
        g.globalAlpha = groups[gi].color ? 1 : 0.5; // no known kind: a soft muted fill, one fill so overlaps stay even
        g.fill();
        g.globalAlpha = 1;
      });
    };

    // One loop, running only while the chart is on screen and the tab is visible.
    const frame = (now: number) => { raf = 0; paint(now - t0, false); wake(); };
    const wake = () => { if (!raf && !ferro && seen && onScreen && !document.hidden && !still) raf = requestAnimationFrame(frame); };
    const sleep = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const redraw = () => (still ? paint(0, seen) : paint(seen ? performance.now() - t0 : 0, false));

    colours(); layout();

    // Liquid motion through the ferrofluid engine: one bead per dot, its home on the dot's slot. The painter below
    // stays the still frame (reduced motion, motion="still") and the fallback.
    let ferro: Ferro | null = null, poured = false;
    const enginePalette = () => groups.map((grp, gi) => {
      if (grp.color) return fills[gi];
      const a = parseColor(fills[gi]), b = parseColor("var(--ds-background-100)", cv);
      return `rgb(${a.map((v, k) => Math.round((v * 0.5 + b[k] * 0.5) * 255)).join(",")})`;
    });
    if (!still && seen && groups.length <= 8) {
      try {
        ferro = new Ferro({
          canvas: cv,
          name: "dot field",
          // Low cohesion: at 0.3 the beads pulled each other into clumps (6.6 px mean off their slots, measured);
          // at 0.05 they stay on their slots (0.4 px) and only the field fuses neighbours the wave brings close.
          sim: { spacing: pitch / 2, viscosity: 4, tension: 0.05 },
          look: { mode: "data", theme: currentTheme(), spectrum: FERRO_SPECTRUM, palette: enginePalette(), intensity: 0.45, splat: pitch < 14 ? 1.36 : 1.46, dome: pitch * 0.4, shadow: 0.35 },
          pointer: "repel",
          pointerRadius: pitch * 4.2,
          pointerStrength: 0.5,
          reducedMotion: false,
          layout(sim) {
            sim.clear();
            sim.homeK = 110;
            for (const p of dots) {
              const b = sim.add(p.bx, poured ? p.by : -pitch - (p.by % (pitch * 3)), p.g);
              if (b < 0) break;
              sim.hasHome[b] = 1; sim.hx[b] = p.bx; sim.hy[b] = p.by;
              sim.delay[b] = poured ? 0 : p.delay / 1000;
            }
            poured = true;
          },
          script(sim, t) {
            // One slow wave, eight dots long, as the painter's drift.
            const A = pitch * 0.16, k = (2 * Math.PI) / (pitch * 8);
            let b = 0;
            for (const p of dots) {
              if (!sim.alive[b]) break;
              sim.hx[b] = p.bx + A * Math.sin(k * p.bx + k * 0.5 * p.by - t * 0.7);
              sim.hy[b] = p.by + A * 0.8 * Math.cos(k * 0.6 * p.bx - k * p.by - t * 0.55);
              b++;
            }
          },
        });
        if (ferro.renderer !== "webgl2") { ferro.destroy(); ferro = null; }
        else ferro.start();
      } catch {
        ferro = null;
      }
    }

    if (seen && !still) t0 = performance.now();
    if (!ferro) redraw();
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); else sleep(); });
    io.observe(cv);
    const onVisibility = () => (document.hidden ? sleep() : wake());
    document.addEventListener("visibilitychange", onVisibility);
    const at = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.in = true; };
    const leave = () => { ptr.in = false; };
    if (!still && !ferro) { cv.addEventListener("pointermove", at); cv.addEventListener("pointerdown", at); cv.addEventListener("pointerleave", leave); }
    // With the engine, a new width lays the grid out again; the engine sees the new size and re-seats the beads.
    const ro = new ResizeObserver(() => { if (cv.clientWidth !== lastWidth) {
        layout();
        if (!ferro) return redraw();
        ferro.setSim({ spacing: pitch / 2 });
        ferro.setLook({ splat: pitch < 14 ? 1.36 : 1.46, dome: pitch * 0.4 });
        ferro.relayout();
      } });
    ro.observe(cv);
    const stopTheme = subscribeTheme(() => {
      colours();
      if (ferro) ferro.setLook({ theme: currentTheme(), palette: enginePalette() });
      else redraw();
    });
    return () => {
      ferro?.destroy();
      sleep(); io.disconnect(); ro.disconnect(); stopTheme();
      document.removeEventListener("visibilitychange", onVisibility);
      cv.removeEventListener("pointermove", at); cv.removeEventListener("pointerdown", at); cv.removeEventListener("pointerleave", leave);
    };
  }, [seen, groupsKey, total, fixedPitch, perDot, motion]);

  const keyText = key
    ? `Each dot is ${formatCount(key.per)} ${key.per === 1 ? unitLabel.replace(/s$/, "") : unitLabel}.${key.missing.length ? ` ${listNames(key.missing)} ${key.missing.length > 1 ? "are" : "is"} too small for a dot and counted only in the list.` : ""}`
    : "";

  return (
    <div className={cn("flex flex-col gap-3", className)} ref={frameRef}>
      <canvas
        aria-label={`${label}: ${groups.map((g) => `${g.label} ${formatCount(g.count)}`).join(", ")}${key ? `. ${formatCount(key.dots)} dots, each ${formatCount(key.per)} ${unitLabel}` : ""}.`}
        className="block min-h-6 w-full touch-pan-y"
        ref={canvasRef}
        role="img"
      />
      {keyText && <p className="text-[13px] text-[var(--ds-gray-900)]">{keyText}</p>}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[var(--ds-gray-900)]">
        {groups.map((g) => (
          <li className="inline-flex items-center gap-1.5" key={g.label}>
            <span
              aria-hidden="true"
              className="inline-block size-2 shrink-0 rounded-full"
              style={{ background: g.color ?? "color-mix(in srgb, var(--ds-gray-700) 50%, transparent)" }}
            />
            {g.label}
            <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{formatCount(g.count)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type DotHistogramMark = { label: string; value: number };

export function DotHistogram({
  bins,
  className,
  color = "var(--ds-sky-700)",
  format = (v) => formatCount(Math.round(v)),
  height = 260,
  label,
  marks = [],
  maxStack = 14,
  motion = "liquid",
  perDot,
  unitLabel = "items",
}: {
  /** Log-spaced bins, e.g. from logBins() in lib/dot-scale. */
  bins: readonly Bin[];
  className?: string;
  color?: string;
  /** How a value on the axis is written, e.g. (g) => `${g} g`. */
  format?: (value: number) => string;
  height?: number;
  /** What is counted, for screen readers: "Packages by size". */
  label: string;
  /** Named items placed on the axis. */
  marks?: readonly DotHistogramMark[];
  /** Most dots in one stack when the unit is picked for you. */
  maxStack?: number;
  /** "liquid": the dots pour in and settle on first view. "still": drawn at once. */
  motion?: DotMotion;
  /** Items per dot. Default: a round number that keeps the tallest stack within maxStack. */
  perDot?: number;
  unitLabel?: string;
}) {
  const [frameRef, seen] = useFirstView<HTMLDivElement>();
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [frameRef]);

  const unit = perDot && perDot > 0 ? perDot : dotUnit(Math.max(0, ...bins.map((b) => b.count)), maxStack);
  const summary = `${label}, log scale, one dot for ${unit === 1 ? "each" : `about ${formatCount(unit)}`} ${unitLabel}${marks.length ? `; marked: ${marks.map((m) => `${m.label} ${format(m.value)}`).join(", ")}` : ""}.`;

  let plot = null;
  if (width > 0 && bins.length) {
    const pad = 12, base = height - 44, lo = Math.log10(bins[0].min), hi = Math.log10(bins[bins.length - 1].max);
    const x = (v: number) => pad + ((Math.log10(v) - lo) / (hi - lo || 1)) * (width - 2 * pad);
    const column = (width - 2 * pad) / bins.length, r = Math.min(column * 0.36, 5.5), step = r * 2.35;
    const top = marks.length ? 56 : 8; // room for the mark labels above the stacks
    const stackRoom = Math.max(1, Math.floor((base - 8 - top) / step) + 1);
    const dots = bins.flatMap((b, i) => {
      const n = Math.min(stackRoom, dotsFor(b.count, unit)), cx = pad + (i + 0.5) * column;
      return Array.from({ length: n }, (_, j) => {
        const cy = base - 8 - j * step; // each dot falls from above the plot into its place, column by column
        return <circle cx={cx} cy={cy} key={`${i}-${j}`} r={r} style={{ "--d": `${Math.round((i / bins.length) * 900 + j * 45)}ms`, "--fall": `${Math.round(cy + r * 2)}px` } as React.CSSProperties} />;
      });
    });
    const sorted = [...marks].sort((a, b) => a.value - b.value);
    plot = (
      <svg aria-hidden="true" className={cn("block overflow-visible", motion === "liquid" && "dot-pour", seen && "is-shown")} height={height} width={width}>
        <g style={{ fill: color }}>{dots}</g>
        <line stroke="var(--ds-gray-alpha-500)" x1={pad} x2={width - pad} y1={base} y2={base} />
        {logTicks(bins[0].min, bins[bins.length - 1].max).map((t) => (
          <g key={t}>
            <line stroke="var(--ds-gray-alpha-500)" x1={x(t)} x2={x(t)} y1={base} y2={base + 6} />
            <text fill="var(--ds-gray-900)" fontSize={12} textAnchor="middle" x={x(t)} y={base + 22}>{format(t)}</text>
          </g>
        ))}
        {sorted.map((m, i) => {
          const mx = x(m.value), up = i % 2 ? 18 : 40, anchor = mx < 110 ? "start" : mx > width - 110 ? "end" : "middle";
          return (
            <g key={m.label}>
              <line stroke="var(--ds-gray-600)" strokeDasharray="2 3" x1={mx} x2={mx} y1={up + 6} y2={base} />
              <circle cx={mx} cy={base} fill="var(--ds-gray-1000)" r={3.4} />
              <text fill="var(--ds-gray-1000)" fontSize={13} fontWeight={600} textAnchor={anchor} x={mx} y={up}>
                {m.label} <tspan fill="var(--ds-gray-900)" fontWeight={400}>{format(m.value)}</tspan>
              </text>
            </g>
          );
        })}
        <text fill="var(--ds-gray-900)" fontSize={12} textAnchor="end" x={width - pad} y={height - 4}>
          Each dot is {unit === 1 ? "one" : `about ${formatCount(unit)}`} {unit === 1 ? unitLabel.replace(/s$/, "") : unitLabel}
        </text>
      </svg>
    );
  }

  return (
    <div className={cn("w-full", className)} ref={frameRef} role="img" aria-label={summary} style={{ minHeight: height }}>
      {plot}
    </div>
  );
}
