"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { dotGrid, dotsFor, dotUnit, logTicks, type Bin } from "@/lib/dot-scale";
import { subscribeTheme } from "@/lib/theme";

/**
 * Dot charts: every mark is a round dot, colour is the only fill, text stays neutral.
 * - DotField: one dot for every item, grouped and coloured by category, so a total reads as a crowd you can see.
 * - DotHistogram: counts over a log scale as stacks of dots (one dot ≈ N items), with named items marked on it.
 * Both grow in on first view; with reduced motion they are drawn at once.
 */

const formatCount = (n: number) => n.toLocaleString("en-US");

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
  /** A CSS colour or var(--token). Leave it out for items of no known kind: they are drawn hollow. */
  color?: string;
};

export function DotField({
  className,
  groups,
  label,
  pitch: fixedPitch,
}: {
  className?: string;
  groups: readonly DotFieldGroup[];
  /** What the dots are, for screen readers: "Projects by status". */
  label: string;
  /** Px from one dot to the next. Default: by width, 4–6.4 px. */
  pitch?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frameRef, seen] = useFirstView<HTMLDivElement>();
  const total = groups.reduce((sum, g) => sum + g.count, 0);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !seen) return;
    let shown = 0, raf = 0;
    const paint = (upto: number) => {
      const w = cv.clientWidth;
      if (!w) return;
      const pitch = fixedPitch ?? (w >= 900 ? 6.4 : w >= 560 ? 5.2 : 4);
      const { columns, rows } = dotGrid(total, w, pitch);
      const dpr = Math.min(2, window.devicePixelRatio || 1), h = Math.ceil(rows * pitch);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = `${h}px`;
      }
      const g = cv.getContext("2d");
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const r = pitch * 0.36, hollow = resolveColor(cv, "var(--ds-gray-600)");
      let i = 0;
      for (const group of groups) {
        g.beginPath();
        for (let k = 0; k < group.count && i < upto; k++, i++) {
          const x = (i % columns) * pitch + pitch / 2, y = Math.floor(i / columns) * pitch + pitch / 2;
          g.moveTo(x + r, y);
          g.arc(x, y, r, 0, Math.PI * 2);
        }
        if (group.color) { g.fillStyle = resolveColor(cv, group.color); g.fill(); }
        else { g.strokeStyle = hollow; g.lineWidth = 0.8; g.stroke(); }
        if (i >= upto) break;
      }
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { shown = total; paint(total); }
    else {
      const t0 = performance.now();
      const grow = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        shown = Math.round(total * (1 - (1 - k) ** 3));
        paint(shown);
        if (k < 1) raf = requestAnimationFrame(grow);
      };
      raf = requestAnimationFrame(grow);
    }
    const observer = new ResizeObserver(() => paint(shown));
    observer.observe(cv);
    const stopTheme = subscribeTheme(() => paint(shown));
    return () => { cancelAnimationFrame(raf); observer.disconnect(); stopTheme(); };
  }, [seen, groups, total, fixedPitch]);

  return (
    <div className={cn("flex flex-col gap-3", className)} ref={frameRef}>
      <canvas
        aria-label={`${label}: ${formatCount(total)} dots, one for each. ${groups.map((g) => `${g.label} ${formatCount(g.count)}`).join(", ")}.`}
        className="block min-h-6 w-full"
        ref={canvasRef}
        role="img"
      />
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[var(--ds-gray-900)]">
        {groups.map((g) => (
          <li className="inline-flex items-center gap-1.5" key={g.label}>
            <span
              aria-hidden="true"
              className="inline-block size-2 shrink-0 rounded-full"
              style={g.color ? { background: g.color } : { boxShadow: "inset 0 0 0 1.2px var(--ds-gray-600)" }}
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
  maxStack?: number;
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

  const unit = dotUnit(Math.max(0, ...bins.map((b) => b.count)), maxStack);
  const summary = `${label}, log scale, one dot for ${unit === 1 ? "each" : `about ${formatCount(unit)}`} ${unitLabel}${marks.length ? `; marked: ${marks.map((m) => `${m.label} ${format(m.value)}`).join(", ")}` : ""}.`;

  let plot = null;
  if (width > 0 && bins.length) {
    const pad = 12, base = height - 44, lo = Math.log10(bins[0].min), hi = Math.log10(bins[bins.length - 1].max);
    const x = (v: number) => pad + ((Math.log10(v) - lo) / (hi - lo || 1)) * (width - 2 * pad);
    const column = (width - 2 * pad) / bins.length, r = Math.min(column * 0.36, 5.5), step = r * 2.35;
    const top = marks.length ? 56 : 8; // room for the mark labels above the stacks
    const stackRoom = Math.max(1, Math.floor((base - 8 - top) / step) + 1);
    let k = 0;
    const dots = bins.flatMap((b, i) => {
      const n = Math.min(stackRoom, dotsFor(b.count, unit)), cx = pad + (i + 0.5) * column;
      return Array.from({ length: n }, (_, j) => (
        <circle cx={cx} cy={base - 8 - j * step} key={`${i}-${j}`} r={r} style={{ "--d": `${(k++ * 6) % 900}ms` } as React.CSSProperties} />
      ));
    });
    const sorted = [...marks].sort((a, b) => a.value - b.value);
    plot = (
      <svg aria-hidden="true" className={cn("dot-reveal block overflow-visible", seen && "is-shown")} height={height} width={width}>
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
          one dot ≈ {formatCount(unit)} {unitLabel}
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
