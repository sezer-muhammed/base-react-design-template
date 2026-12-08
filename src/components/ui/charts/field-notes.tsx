"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { logScale } from "@/lib/chart-scales";
import { logTicks, type Bin } from "@/lib/dot-scale";
import {
  ChartFoot,
  formatCount,
  formatShare,
  motionState,
  NEUTRAL_FILL,
  NumbersTable,
  tint,
  useFirstView,
  useReducedMotion,
  useWidth,
} from "./chart-kit";
import styles from "./field-notes.module.css";

/**
 * Field notes: a chart that annotates itself, the way a careful reader marks up a page, in the system's own
 * language. Hairline ink draws itself in order; the part that matters is circled with a line of light and
 * opened up below through a soft beam; side notes are pointed at with a curved leader that ends in a dot.
 * Fills are colour as light (a soft gradient, a glow under the focus), text stays neutral.
 * - FieldNotes: a whole as one bar, one part magnified into its own bar, an optional aside list.
 * - FieldNotesCurve: a distribution on a log axis, a shaded band with its share, named values circled.
 * Reduced motion: drawn at once, no movement.
 */

export type FieldNotesPart = {
  id: string;
  label: string;
  value: number;
  /** A CSS colour or var(--token). None: a neutral fill. */
  color?: string;
  /** A short code used when the full label does not fit ("CR"). */
  code?: string;
  href?: string;
};

type Box = { x: number; w: number };
type Placed<T> = T & Box;

/** Width of a line of sans text, roughly, for layout before it is drawn. */
let measurer: CanvasRenderingContext2D | null | undefined;

/**
 * Width of a line of sans text in px, measured with the page's own font so labels can be kept inside the chart;
 * a generous estimate where there is no canvas (the server, tests).
 */
function textWidth(s: string, size = 13, weight = 600) {
  if (measurer === undefined) measurer = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (!measurer) return s.length * size * (weight >= 600 ? 0.6 : 0.55);
  measurer.font = `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;
  return Math.ceil(measurer.measureText(s).width) + 2;
}

/** Re-renders once the web fonts are in, so measured label widths match the font on screen. */
function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setReady(true));
    return () => { live = false; };
  }, []);
  return ready;
}

/** A rounded rectangle as a path, drawn clockwise from the top-left corner. */
function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + k},${y}H${x + w - k}A${k},${k} 0 0 1 ${x + w},${y + k}V${y + h - k}A${k},${k} 0 0 1 ${x + w - k},${y + h}H${x + k}A${k},${k} 0 0 1 ${x},${y + h - k}V${y + k}A${k},${k} 0 0 1 ${x + k},${y}Z`;
}

/** A smooth curve through points (Catmull-Rom as cubic Béziers). */
function smoothPath(points: readonly (readonly [number, number])[]) {
  if (!points.length) return "";
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] ?? p2;
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/** One stroke of ink. `length` (px, rough) sets how long it takes to draw. */
function Ink({ className, color, d, delay, length }: { className?: string; color?: string; d: string; delay: number; length: number }) {
  return (
    <path
      className={cn(styles.ink, className)}
      d={d}
      pathLength={1}
      style={{ "--d": `${Math.round(delay)}ms`, "--dur": `${Math.round(Math.min(1500, 320 + length * 1.3))}ms`, ...(color ? { "--c": color } : {}) } as CSSProperties}
    />
  );
}

/** Text that fades in after its ink. */
function Note({ anchor = "start", children, className, delay, href, x, y }: { anchor?: "start" | "middle" | "end"; children: ReactNode; className?: string; delay: number; href?: string; x: number; y: number }) {
  const text = (
    <text className={className ?? styles.label} data-fade="" style={{ "--d": `${Math.round(delay)}ms` } as CSSProperties} textAnchor={anchor} x={x} y={y}>
      {children}
    </text>
  );
  return href ? <a href={href}>{text}</a> : text;
}

function lay<T extends { value: number }>(items: readonly T[], x: number, width: number): Placed<T>[] {
  const total = items.reduce((s, p) => s + Math.max(0, p.value), 0) || 1;
  let at = x;
  return items.map((p) => {
    const w = (Math.max(0, p.value) / total) * width;
    const placed = { ...p, x: at, w };
    at += w;
    return placed;
  });
}

/** Where a thin slice sits, in words, for the note that names it. */
function whereIs(part: Box, all: readonly Placed<FieldNotesPart>[], width: number) {
  const c = part.x + part.w / 2;
  if (c > width * 0.9) return "the thin slice at the far right";
  if (c < width * 0.1) return "the thin slice at the far left";
  const i = all.findIndex((p) => p.x === part.x);
  const before = all[i - 1];
  return before ? `the thin slice after ${before.label}` : "a thin slice";
}

export function FieldNotes({
  aside,
  caption,
  className,
  focus,
  format = formatCount,
  label,
  lede,
  notes = [],
  parts,
  shareLabel = "of all",
}: {
  /** A list pointed at from one part of the bar: "Gone or maybe gone: Extinct 165, …". */
  aside?: { partId: string; title: string; items: readonly { label: string; value: number; href?: string }[] };
  /** A short line above the bar: "All 11,195 assessed species". */
  caption?: string;
  className?: string;
  /** The part to circle and open up, and what it is made of. */
  focus: { partId: string; parts: readonly FieldNotesPart[] };
  format?: (value: number) => string;
  /** What the chart shows, for screen readers and the table caption. */
  label: string;
  /** A sentence above the chart, in larger type; wrap a second clause in <span> to soften it. */
  lede?: ReactNode;
  /** Extra notes under the aside. Parts too thin to label get a note of their own. */
  notes?: readonly string[];
  parts: readonly FieldNotesPart[];
  /** How the focus share is said: "of assessed". */
  shareLabel?: string;
}) {
  const [frameRef, width] = useWidth<HTMLDivElement>();
  useFontsReady();
  const [viewRef, seen] = useFirstView<HTMLDivElement>(0.25);
  const reduced = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0);
  const focusPart = parts.find((p) => p.id === focus.partId);
  const focusColor = focusPart?.color ?? NEUTRAL_FILL;

  let svg: ReactNode = null;
  let height = 0;
  if (width > 0 && total > 0 && focusPart) {
    const W = width, narrow = W < 640, x0 = 1, bw = W - 2, by = caption || narrow ? 30 : 30, bh = narrow ? 36 : 44, r = 10;
    const bar = lay(parts, x0, bw);
    const fp = bar.find((p) => p.id === focus.partId)!;
    const ap = aside ? bar.find((p) => p.id === aside.partId) : undefined;
    const out: ReactNode[] = [];
    const thin: string[] = [];

    // The whole: soft fills inside a rounded outline, dividers between parts.
    const clip = `fn-${uid}-bar`;
    out.push(
      <defs key="defs">
        <clipPath id={clip}><path d={roundedRect(x0, by, bw, bh, r)} /></clipPath>
        <filter height="300%" id={`fn-${uid}-blur`} width="200%" x="-50%" y="-100%"><feGaussianBlur stdDeviation={narrow ? 10 : 14} /></filter>
        {[...bar, ...focus.parts].map((p, i) => (
          <linearGradient id={`fn-${uid}-g${i}`} key={i} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={p.color ?? NEUTRAL_FILL} stopOpacity={0.5} />
            <stop offset="1" stopColor={p.color ?? NEUTRAL_FILL} stopOpacity={0.2} />
          </linearGradient>
        ))}
      </defs>,
    );
    // Light pooled under the part that matters.
    out.push(<ellipse cx={fp.x + fp.w / 2} cy={by + bh / 2} data-fade="" fill={focusColor} filter={`url(#fn-${uid}-blur)`} key="glow" opacity={0.35} rx={Math.max(fp.w / 2 + 16, 28)} ry={bh / 2 + 10} style={{ "--d": "700ms" } as CSSProperties} />);
    out.push(
      <g clipPath={`url(#${clip})`} data-fade="" key="fills" style={{ "--d": "250ms" } as CSSProperties}>
        {bar.map((p, i) => <rect fill={`url(#fn-${uid}-g${i})`} height={bh} key={p.id} width={p.w + 0.5} x={p.x} y={by} />)}
      </g>,
    );
    out.push(<Ink className={styles.strong} d={roundedRect(x0, by, bw, bh, r)} delay={0} key="outline" length={2 * (bw + bh)} />);
    bar.slice(1).forEach((p, i) => { if (p.w > 0) out.push(<Ink d={`M${p.x},${by + 3}V${by + bh - 3}`} delay={450 + i * 80} key={`div-${p.id}`} length={bh} />); });

    // Labels: inside the part when they fit, else in one row above the bar, else in a note.
    const taken: [number, number][] = [];
    if (caption && !narrow) taken.push([x0, x0 + textWidth(caption, 12, 400) + 4]);
    if (caption && !narrow) out.push(<Note className={styles.note} delay={200} key="caption" x={x0} y={by - 10}>{caption}</Note>);
    bar.forEach((p, i) => {
      const text = `${p.label} ${format(p.value)}`;
      if (p.id === fp.id && fp.w < textWidth(text) + 24) return; // the focus is labelled where it opens up
      if (textWidth(text) + 24 <= p.w) {
        out.push(<Note delay={600 + i * 60} href={p.href} key={`in-${p.id}`} x={p.x + 12} y={by + bh / 2 + 4.5}>{p.label}<tspan className={styles.value}> {format(p.value)}</tspan></Note>);
        return;
      }
      if (ap && p.id === ap.id) return; // the aside names it
      const w = textWidth(text), want = Math.min(x0 + bw - w, Math.max(x0, p.x + p.w / 2 - w / 2));
      if (!taken.some(([a, b]) => want < b + 14 && want + w > a - 14)) {
        taken.push([want, want + w]);
        out.push(<Note delay={600 + i * 60} href={p.href} key={`up-${p.id}`} x={want} y={by - 10}>{p.label}<tspan className={styles.value}> {format(p.value)}</tspan></Note>);
      } else thin.push(`${p.label} ${format(p.value)}: ${whereIs(p, bar, W)}`);
    });

    // The focus: circled with a line of its own light, opened up through a soft beam into a bar of its own.
    const ring = { x: fp.x - 7, y: by - 7, w: fp.w + 14, h: bh + 14 };
    out.push(<Ink className={styles.lit} color={focusColor} d={roundedRect(ring.x, ring.y, ring.w, ring.h, ring.h / 2)} delay={950} key="ring" length={2 * (ring.w + ring.h)} />);
    const iw = narrow ? bw : Math.round(bw * 0.6), iy = by + bh + (narrow ? 82 : 92), ih = bh, beamTop = by + bh + 9, beamEnd = iy - 34;
    out.push(<path d={`M${fp.x},${beamTop}L${fp.x + fp.w},${beamTop}L${x0 + iw},${beamEnd}L${x0},${beamEnd}Z`} data-fade="" fill={tint(focusColor, 9)} key="beam" style={{ "--d": "1150ms" } as CSSProperties} />);
    out.push(<Ink className={styles.soft} d={`M${fp.x},${beamTop}L${x0},${beamEnd}`} delay={1100} key="beam-l" length={Math.hypot(fp.x - x0, beamEnd - beamTop)} />);
    out.push(<Ink className={styles.soft} d={`M${fp.x + fp.w},${beamTop}L${x0 + iw},${beamEnd}`} delay={1150} key="beam-r" length={Math.hypot(fp.x + fp.w - x0 - iw, beamEnd - beamTop)} />);
    out.push(
      <Note className={styles.title} delay={1300} href={fp.href} key="focus-title" x={x0} y={iy - 12}>
        {fp.label}<tspan className={styles.value}> {format(fp.value)}, {formatShare(fp.value, total)} {shareLabel}</tspan>
      </Note>,
    );
    const zoom = lay(focus.parts, x0, iw);
    const clip2 = `fn-${uid}-zoom`;
    out.push(<defs key="defs2"><clipPath id={clip2}><path d={roundedRect(x0, iy, iw, ih, r)} /></clipPath></defs>);
    out.push(<ellipse cx={x0 + iw / 2} cy={iy + ih / 2} data-fade="" fill={focusColor} filter={`url(#fn-${uid}-blur)`} key="glow2" opacity={0.22} rx={iw / 2} ry={ih / 2 + 8} style={{ "--d": "1500ms" } as CSSProperties} />);
    out.push(
      <g clipPath={`url(#${clip2})`} data-fade="" key="zoom-fills" style={{ "--d": "1450ms" } as CSSProperties}>
        {zoom.map((p, i) => <rect fill={`url(#fn-${uid}-g${bar.length + i})`} height={ih} key={p.id} width={p.w + 0.5} x={p.x} y={iy} />)}
      </g>,
    );
    out.push(<Ink className={styles.strong} d={roundedRect(x0, iy, iw, ih, r)} delay={1350} key="zoom-outline" length={2 * (iw + ih)} />);
    zoom.slice(1).forEach((p, i) => out.push(<Ink d={`M${p.x},${iy + 3}V${iy + ih - 3}`} delay={1700 + i * 80} key={`zdiv-${p.id}`} length={ih} />));
    const coded: string[] = [];
    const below: Placed<FieldNotesPart>[] = [];
    zoom.forEach((p, i) => {
      const full = `${p.label} ${format(p.value)}`, short = `${p.code ?? ""} ${format(p.value)}`;
      const fits = textWidth(full) + 18 <= p.w, codeFits = !!p.code && textWidth(short) + 16 <= p.w;
      if (!fits && !codeFits) { below.push(p); return; }
      if (!fits) coded.push(`${p.code} is ${p.label}`);
      out.push(
        <Note delay={1800 + i * 90} href={p.href} key={`z-${p.id}`} x={p.x + 9} y={iy + ih / 2 + 4.5}>
          {fits ? p.label : p.code}<tspan className={styles.value}> {format(p.value)}</tspan>
        </Note>,
      );
    });
    let y = iy + ih + 22;
    below.forEach((p, i) => {
      out.push(<Note delay={1900 + i * 90} href={p.href} key={`zb-${p.id}`} x={Math.min(p.x + 2, x0 + iw - textWidth(`${p.label} ${format(p.value)}`))} y={y}>{p.label}<tspan className={styles.value}> {format(p.value)}</tspan></Note>);
      y += 20;
    });
    if (coded.length) {
      out.push(<Note anchor={narrow ? "start" : "end"} className={styles.note} delay={2000} key="codes" x={narrow ? x0 : x0 + iw} y={y}>{coded.join(", ")}</Note>);
      y += 20;
    }
    let bottom = y;

    // The aside: a short list beside the opened bar (below it on narrow screens), pointed at from its part.
    const lines = [...thin, ...notes];
    const asideW = aside ? Math.max(textWidth(`${aside.title} ${format(ap?.value ?? 0)}`, 14), ...aside.items.map((it) => textWidth(`${it.label} ${format(it.value)}`, 12, 400) + 16)) : 0;
    const besideFits = !narrow && x0 + iw + 48 + Math.max(asideW, ...lines.map((l) => Math.min(textWidth(l, 12, 400), 320))) <= W;
    const gx = besideFits ? x0 + iw + 48 : x0, gy = besideFits ? iy - 12 : bottom + 26;
    if (aside && ap) {
      out.push(<Ink className={styles.lit} color={ap.color ?? NEUTRAL_FILL} d={roundedRect(ap.x - 5, by - 5, ap.w + 10, bh + 10, (bh + 10) / 2)} delay={1600} key="aside-ring" length={2 * (ap.w + bh + 20)} />);
      if (besideFits) {
        const from: [number, number] = [ap.x + ap.w / 2, by + bh + 7], to: [number, number] = [gx + Math.min(asideW / 2, 120), gy - 22];
        const mid: [number, number] = [(from[0] + to[0]) / 2 + 30, (from[1] + to[1]) / 2 - 6];
        out.push(<Ink className={styles.soft} d={`M${from[0]},${from[1]}Q${mid[0]},${mid[1]} ${to[0]},${to[1]}`} delay={1750} key="aside-lead" length={Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.1} />);
        out.push(<circle className={styles.pin} cx={to[0]} cy={to[1]} data-pop="" key="aside-pin" r={2.6} style={{ "--d": "2300ms" } as CSSProperties} />);
      }
      out.push(<Note className={styles.title} delay={1900} href={ap.href} key="aside-title" x={gx} y={gy}>{aside.title}<tspan className={styles.value}> {format(ap.value)}</tspan></Note>);
      aside.items.forEach((it, i) => {
        const ly = gy + 24 + i * 21;
        out.push(<Ink className={styles.soft} d={`M${gx + 1},${ly - 4}H${gx + 8}`} delay={2000 + i * 80} key={`aside-dash-${i}`} length={8} />);
        out.push(<Note className={styles.note} delay={2050 + i * 80} href={it.href} key={`aside-${i}`} x={gx + 14} y={ly}>{it.label} {format(it.value)}</Note>);
      });
      bottom = Math.max(bottom, gy + 24 + aside.items.length * 21);
    }
    lines.forEach((line, i) => {
      out.push(<Note className={styles.note} delay={2300 + i * 80} key={`note-${i}`} x={gx} y={bottom + 8 + i * 20}>{line}</Note>);
    });
    bottom += lines.length ? 8 + lines.length * 20 : 0;
    height = Math.ceil(bottom + 6);
    svg = (
      <svg aria-hidden="true" className={cn(styles.svg, "block overflow-visible")} height={height} width={W}>
        {out}
      </svg>
    );
  }

  const rows = [
    ...parts.map((p) => [p.label, format(p.value), formatShare(p.value, total)]),
    ...focus.parts.map((p) => [`${focusPart?.label ?? ""}: ${p.label}`, format(p.value), formatShare(p.value, total)]),
    ...(aside?.items ?? []).map((it) => [it.label, format(it.value), formatShare(it.value, total)]),
  ];

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)} data-chart-motion={motionState(seen, reduced)} ref={viewRef}>
      {lede ? <p className="max-w-[34ch] text-[20px] font-semibold leading-[1.25] text-[var(--ds-gray-1000)] sm:text-[24px] [&_span]:font-medium [&_span]:text-[var(--ds-gray-900)]">{lede}</p> : null}
      <div
        aria-label={`${label}: ${parts.map((p) => `${p.label} ${format(p.value)}`).join(", ")}. ${focusPart?.label ?? ""}: ${focus.parts.map((p) => `${p.label} ${format(p.value)}`).join(", ")}.`}
        className="w-full"
        ref={frameRef}
        role="img"
        style={{ minHeight: height || 220 }}
      >
        {svg}
      </div>
      <ChartFoot>
        <NumbersTable caption={label} columns={["", "Count", "Share"]} rows={rows} />
      </ChartFoot>
    </div>
  );
}

export type FieldNotesMark = { label: string; value: number; short?: string; href?: string };

export function FieldNotesCurve({
  band,
  bins,
  className,
  color = "var(--ds-sky-700)",
  format = (v) => formatCount(v),
  label,
  lede,
  marks = [],
  note,
}: {
  /** A range to shade and say the share of: everything between `from` and `to` on the axis. */
  band?: { from: number; to: number; label?: (count: number, share: string) => string };
  /** Log-spaced bins (lib/dot-scale logBins). */
  bins: readonly Bin[];
  className?: string;
  color?: string;
  /** How a value on the axis is written: (g) => `${g} g`. */
  format?: (value: number) => string;
  label: string;
  lede?: ReactNode;
  /** Named values, circled on the axis. `short` is used on narrow screens. */
  marks?: readonly FieldNotesMark[];
  /** Where the numbers come from, under the chart. */
  note?: ReactNode;
}) {
  const [frameRef, width] = useWidth<HTMLDivElement>();
  useFontsReady();
  const [viewRef, seen] = useFirstView<HTMLDivElement>(0.25);
  const reduced = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const counted = bins.reduce((s, b) => s + b.count, 0);
  const inBand = band ? bins.filter((b) => b.min >= band.from * 0.999 && b.max <= band.to * 1.001).reduce((s, b) => s + b.count, 0) : 0;
  const bandText = band ? (band.label ?? ((n, share) => `${share} of them, ${formatCount(n)}, sit here`))(inBand, formatShare(inBand, counted)) : "";

  const narrow = width > 0 && width < 640;
  const H = (narrow ? 320 : 330) + (band ? 30 : 0);
  let svg: ReactNode = null;
  if (width > 0 && bins.length && counted > 0) {
    const W = width, pad = 8, base = H - 38 - (band ? 30 : 0), sorted = [...marks].sort((a, b) => a.value - b.value);
    const lo = bins[0].min, hi = bins[bins.length - 1].max, x = logScale(lo, hi, pad, W - pad);
    // Mark labels in rows above the curve: each takes the first row where it fits.
    const rowH = 26, rowsTaken: [number, number][][] = [];
    const labels = sorted.map((m) => {
      const name = narrow && m.short ? m.short : m.label, w = textWidth(name) + textWidth(` ${format(m.value)}`, 13, 400);
      const mx = x(m.value), left = Math.max(2, Math.min(W - w - 2, mx - w / 2));
      let row = 0;
      while (rowsTaken[row]?.some(([a, b]) => left < b + 12 && left + w > a - 12)) row++;
      (rowsTaken[row] ??= []).push([left, left + w]);
      return { m, name, mx, left, w, row };
    });
    const rows = Math.max(1, rowsTaken.length), top = 18 + rows * rowH + 16;
    const peak = Math.max(...bins.map((b) => b.count)), y = (c: number) => base - (c / peak) * (base - top);
    const pts: [number, number][] = [[x(lo), base], ...bins.map((b) => [x(Math.sqrt(b.min * b.max)), y(b.count)] as [number, number]), [x(hi), base]];
    const curve = smoothPath(pts), area = `${curve}L${x(hi)},${base}L${x(lo)},${base}Z`;
    const clipArea = `fc-${uid}-area`, grad = `fc-${uid}-grad`;
    const out: ReactNode[] = [
      <defs key="defs">
        <clipPath id={clipArea}><path d={area} /></clipPath>
        <linearGradient id={grad} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.36} />
          <stop offset="1" stopColor={color} stopOpacity={0.06} />
        </linearGradient>
      </defs>,
      <path d={area} data-fade="" fill={`url(#${grad})`} key="area" style={{ "--d": "500ms" } as CSSProperties} />,
    ];
    if (band) {
      const bx0 = x(band.from), bx1 = x(band.to);
      out.push(
        <g clipPath={`url(#${clipArea})`} data-fade="" key="band" style={{ "--d": "1300ms" } as CSSProperties}>
          <rect fill={color} height={base - top + 20} opacity={0.22} width={bx1 - bx0} x={bx0} y={top - 10} />
        </g>,
      );
      const curveAt = (v: number) => { let c = bins[0].count; for (const b of bins) if (b.min <= v) c = b.count; return y(c); };
      out.push(<Ink className={styles.soft} d={`M${bx0},${base}V${curveAt(band.from) + 4}`} delay={1300} key="band-l" length={base - curveAt(band.from)} />);
      out.push(<Ink className={styles.soft} d={`M${bx1},${base}V${curveAt(band.to * 0.999) + 4}`} delay={1350} key="band-r" length={base - curveAt(band.to)} />);
      // The share of the band, said under the axis with a bracket, clear of every leader above.
      const by = base + 34, words = bandText, tw = textWidth(words, 12, 400), cx = (bx0 + bx1) / 2;
      out.push(<Ink className={styles.soft} d={`M${bx0},${by - 6}V${by}H${bx1}V${by - 6}`} delay={1400} key="band-bracket" length={bx1 - bx0 + 12} />);
      out.push(<Note anchor="start" className={styles.note} delay={1550} key="band-text" x={Math.min(W - tw - 2, Math.max(2, cx - tw / 2))} y={by + 17}>{words}</Note>);
    }
    out.push(<Ink className={styles.strong} d={curve} delay={200} key="curve" length={W * 1.3} />);
    out.push(<Ink d={`M${pad},${base}H${W - pad}`} delay={0} key="axis" length={W} />);
    logTicks(lo, hi).forEach((t, i) => {
      out.push(<Ink className={styles.soft} d={`M${x(t)},${base}V${base + 5}`} delay={150 + i * 40} key={`tick-${t}`} length={5} />);
      out.push(<Note anchor="middle" className={styles.note} delay={400 + i * 40} key={`tl-${t}`} x={x(t)} y={base + 21}>{format(t)}</Note>);
    });
    labels.forEach((l, i) => {
      const ly = 18 + l.row * rowH, d0 = 1600 + i * 150, lx = Math.min(Math.max(l.left + 6, l.mx), l.left + l.w - 6);
      const bend = (i % 2 ? 1 : -1) * Math.min(24, (base - ly) * 0.12);
      out.push(<Ink className={styles.lit} color={color} d={`M${l.mx - 6},${base}a6,6 0 1,0 12,0a6,6 0 1,0 -12,0`} delay={d0} key={`ring-${i}`} length={38} />);
      out.push(<Ink className={styles.soft} d={`M${lx},${ly + 7}Q${(lx + l.mx) / 2 + bend},${(ly + base) / 2} ${l.mx},${base - 9}`} delay={d0 + 120} key={`lead-${i}`} length={base - ly} />);
      out.push(<circle className={styles.pin} cx={l.mx} cy={base - 9} data-pop="" key={`pin-${i}`} r={2.2} style={{ "--d": `${d0 + 700}ms` } as CSSProperties} />);
      // A label pushed against an edge is anchored to that edge, so it can never run past the chart box.
      const atRight = l.left + l.w >= W - 3, atLeft = l.left <= 3;
      out.push(
        <Note anchor={atRight && !atLeft ? "end" : "start"} delay={d0 + 200} href={l.m.href} key={`ml-${i}`} x={atRight && !atLeft ? W - 2 : l.left} y={ly}>
          {l.name}<tspan className={styles.value}> {format(l.m.value)}</tspan>
        </Note>,
      );
    });
    svg = (
      <svg aria-hidden="true" className={cn(styles.svg, "block overflow-visible")} height={H} width={W}>
        {out}
      </svg>
    );
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)} data-chart-motion={motionState(seen, reduced)} ref={viewRef}>
      {lede ? <p className="max-w-[34ch] text-[20px] font-semibold leading-[1.25] text-[var(--ds-gray-1000)] sm:text-[24px] [&_span]:font-medium [&_span]:text-[var(--ds-gray-900)]">{lede}</p> : null}
      <div
        aria-label={`${label}, log scale, ${formatCount(counted)} in all${band ? `; ${bandText}` : ""}${marks.length ? `; marked: ${marks.map((m) => `${m.label} ${format(m.value)}`).join(", ")}` : ""}.`}
        className="w-full"
        ref={frameRef}
        role="img"
        style={{ minHeight: H }}
      >
        {svg}
      </div>
      <ChartFoot note={note ?? "Log scale: each labelled tick is ten times the one before."}>
        <NumbersTable caption={label} columns={["From", "To", "Count"]} rows={bins.filter((b) => b.count).map((b) => [format(b.min), format(b.max), formatCount(b.count)])} />
      </ChartFoot>
    </div>
  );
}
