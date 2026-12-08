"use client";

import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { spreadLabels } from "@/lib/chart-scales";
import {
  ChartDot,
  ChartFoot,
  formatCount,
  formatShare,
  motionState,
  NumbersTable,
  tint,
  useFirstView,
  useOnScreen,
  useReducedMotion,
  useWidth,
} from "./chart-kit";
import type { ChartTable } from "./chart-kit";

/**
 * VesselFill: a share as a measuring glass filled to that level, its layers stacked from the bottom (the most
 * severe settles lowest), with ticks at every quarter, a dashed line for a second level ("with Near
 * Threatened") and a label on every layer. VesselShelf: a row of small glasses, each one share of the same
 * total.
 *
 * On first view the liquid rises and its surface sways once, then settles and stops (about 6 s). The loop
 * runs only while the glass is on screen; under reduced motion the glass is simply full to its level.
 */

export type VesselLayer = {
  label: string;
  value: number;
  /** A CSS colour or var(--token). */
  color: string;
  /** A short name for the label on the glass, e.g. "CR". The legend keeps the full label. */
  code?: string;
};

type Geometry = { x: number; y: number; w: number; h: number; r: number };
type LiquidFrame = { p: number; amp: number; t: number };
type LiquidDriver = { frame: RefObject<LiquidFrame>; listeners: RefObject<Set<(f: LiquidFrame) => void>> };

const FILL_MS = 1900;
const SETTLE_MS = 6500;
const ease = (t: number) => 1 - (1 - t) ** 3.2;

/** One clock for every glass of a chart: rises once, sways, settles; paused while off screen. */
function useLiquid(run: boolean, still: boolean): LiquidDriver {
  const frame = useRef<LiquidFrame>({ p: still ? 1 : 0, amp: 0, t: 0 });
  const listeners = useRef(new Set<(f: LiquidFrame) => void>());
  const elapsed = useRef(0);
  const done = useRef(false);

  useEffect(() => {
    const emit = () => listeners.current.forEach((fn) => fn(frame.current));
    if (still) {
      done.current = true;
      frame.current = { p: 1, amp: 0, t: 0 };
      emit();
      return;
    }
    if (!run || done.current) return;
    let raf = 0;
    const start = performance.now() - elapsed.current;
    const tick = (now: number) => {
      const t = now - start;
      elapsed.current = t;
      if (t >= SETTLE_MS) {
        done.current = true;
        frame.current = { p: 1, amp: 0, t };
        emit();
        return;
      }
      frame.current = { p: ease(Math.min(1, t / FILL_MS)), amp: 2.4 * (1 - t / SETTLE_MS), t };
      emit();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, still]);

  return { frame, listeners };
}

/** An open glass with a rounded bottom. */
const glassShape = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x} ${y} L${x} ${y + h - r} Q${x} ${y + h} ${x + r} ${y + h} L${x + w - r} ${y + h} Q${x + w} ${y + h} ${x + w} ${y + h - r} L${x + w} ${y}`;

const inner = (g: Geometry) => ({ ix: g.x + 5, iw: g.w - 10, iy: g.y + 4, ih: g.h - 9, ir: Math.max(2, g.r - 5) });

/** The y of the liquid's surface at a fraction of the glass's height, fully poured. */
const levelY = (g: Geometry, fraction: number, minPx = 0) => {
  const { iy, ih } = inner(g);
  return iy + ih - Math.max(minPx, fraction * ih);
};

function liquidPaths(g: Geometry, fractions: readonly number[], f: LiquidFrame, minPx: number, phase: number) {
  const { ix, iw, iy, ih } = inner(g), bottom = iy + ih, last = fractions.length - 1;
  const wave = (y: number, amp: number, ph: number) => {
    let d = `M${(ix - 2).toFixed(1)} ${y.toFixed(2)}`;
    for (let k = 1; k <= 24; k++) d += ` L${(ix - 2 + ((iw + 4) * k) / 24).toFixed(1)} ${(y + amp * Math.sin(ph + k * 0.42)).toFixed(2)}`;
    return d;
  };
  let acc = 0;
  const tops = fractions.map((fr) => { acc += fr; return bottom - Math.max(minPx, acc * ih) * f.p; });
  return {
    layers: tops.map((top, i) => `${wave(top, f.amp * (i === last ? 1 : 0.4), phase + i)} L${ix + iw + 2} ${bottom + 4} L${ix - 2} ${bottom + 4} Z`),
    meniscus: last >= 0 ? wave(tops[last], f.amp, phase + last) : "",
  };
}

/** One glass and its liquid; the liquid is redrawn straight from the driver, without React renders. */
function GlassVessel({
  colors,
  driver,
  fractions,
  g,
  index = 0,
  minPx = 0,
}: {
  colors: readonly string[];
  driver: LiquidDriver;
  fractions: readonly number[];
  g: Geometry;
  index?: number;
  minPx?: number;
}) {
  const clipId = `vessel-${useId().replace(/[^\w-]/g, "")}`;
  const layerRefs = useRef<(SVGPathElement | null)[]>([]);
  const meniscusRef = useRef<SVGPathElement>(null);
  const key = `${g.x},${g.y},${g.w},${g.h},${g.r}|${fractions.join(",")}|${minPx}|${index}`;

  useLayoutEffect(() => {
    const [x, y, w, h, r] = key.split("|")[0].split(",").map(Number);
    const geometry = { x, y, w, h, r }, fr = key.split("|")[1].split(",").map(Number);
    const draw = (f: LiquidFrame) => {
      const { layers, meniscus } = liquidPaths(geometry, fr, f, minPx, f.t / 1400 + index);
      layers.forEach((d, i) => layerRefs.current[i]?.setAttribute("d", d));
      meniscusRef.current?.setAttribute("d", meniscus);
    };
    const set = driver.listeners.current;
    draw(driver.frame.current);
    set.add(draw);
    return () => { set.delete(draw); };
  }, [key, driver, minPx, index]);

  const { ix, iw, iy, ih, ir } = inner(g);
  const top = colors[colors.length - 1];
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={`${glassShape(ix, iy - 20, iw, ih + 20, ir)} Z`} />
        </clipPath>
      </defs>
      <path d={glassShape(g.x, g.y, g.w, g.h, g.r)} fill={tint("var(--ds-background-100)", 35)} stroke="var(--ds-gray-alpha-500)" strokeWidth={1.5} />
      <g clipPath={`url(#${clipId})`}>
        {/* Upper layers first, so each lower layer lies over the one above it. */}
        {colors
          .map((color, i) => ({ color, i }))
          .reverse()
          .map(({ color, i }) => (
            <path fill={tint(color, 85)} key={i} ref={(el) => { layerRefs.current[i] = el; }} />
          ))}
        {top ? (
          <path
            fill="none"
            ref={meniscusRef}
            stroke={top}
            strokeWidth={1.5}
            style={{ filter: `drop-shadow(0 0 6px ${tint(top, 60)})` }}
          />
        ) : null}
      </g>
      <path className="stroke-white/90 dark:stroke-white/10" d={`M${g.x + 12} ${g.y + 18} L${g.x + 12} ${g.y + g.h - g.r - 6}`} strokeLinecap="round" strokeWidth={5} />
      <path d={`M${g.x - 5} ${g.y} L${g.x + g.w + 5} ${g.y}`} stroke="var(--ds-gray-alpha-500)" strokeLinecap="round" strokeWidth={1.5} />
    </g>
  );
}

export type VesselMark = {
  /** The level the dashed line marks, in the same unit as the layers (e.g. threatened + near threatened). */
  value: number;
  /** "With Near Threatened" */
  label: string;
  /** For narrow glasses, where the full label does not fit: "+ NT". */
  shortLabel?: string;
};

export function VesselFill({
  children,
  className,
  fillLabel,
  format = formatCount,
  headline,
  label,
  layers,
  mark,
  note,
  table,
  total,
}: {
  /** The words beside the glass: a title and a sentence. The legend follows them. */
  children?: ReactNode;
  className?: string;
  /** The words after the filled count on the glass: "threatened" gives "1,292 threatened". */
  fillLabel?: string;
  format?: (n: number) => string;
  /** The big line above the copy. Default: the filled share, e.g. "11.5% full". */
  headline?: ReactNode;
  /** What the glass shows, for screen readers. */
  label: string;
  /** Bottom up: the first layer settles lowest. */
  layers: readonly VesselLayer[];
  mark?: VesselMark;
  note?: ReactNode;
  table?: ChartTable;
  /** The full glass: what 100% is. */
  total: number;
}) {
  const [ref, seen] = useFirstView<HTMLDivElement>(0.35);
  const onScreen = useOnScreen(ref);
  const reduced = useReducedMotion();
  const driver = useLiquid(seen && onScreen, reduced);
  const [glassRef, width] = useWidth<HTMLDivElement>();
  const filled = layers.reduce((sum, l) => sum + l.value, 0);
  const share = (v: number) => formatShare(v, total, 1);

  let svg: ReactNode = null;
  if (width > 0 && total > 0) {
    const W = Math.min(width, 480), narrow = W < 420, H = narrow ? 410 : 450;
    const tickRoom = 46, labelRoom = narrow ? 92 : 180, gap = 16;
    const gw = Math.max(96, Math.min(200, W - tickRoom - labelRoom - gap));
    const offset = Math.max(0, (W - (tickRoom + gw + gap + labelRoom)) / 2);
    const g: Geometry = { x: offset + tickRoom, y: 26, w: gw, h: H - 50, r: Math.min(40, Math.round(gw * 0.21)) };
    const lx = g.x + g.w + 14;
    const below = layers.map((_, i) => layers.slice(0, i).reduce((sum, l) => sum + l.value / total, 0));
    const mids = layers.map((l, i) => (levelY(g, below[i]) + levelY(g, below[i] + l.value / total)) / 2);
    const markY = mark ? levelY(g, mark.value / total) : null;
    const wanted = markY === null ? mids : [...mids, markY];
    const placed = spreadLabels(wanted.map((y) => y + 4), narrow ? 24 : 22, 12, levelY(g, 0) + 4);
    // The filled count sits above the liquid, or above the dashed line when the two are close.
    const liquidTop = levelY(g, filled / total);
    const fillTop = markY !== null && liquidTop - markY >= 0 && liquidTop - markY < 24 ? markY : liquidTop;
    svg = (
      <svg
        aria-label={`${label}: a glass filled to ${share(filled)}, ${layers.map((l) => `${l.label} ${format(l.value)}`).join(", ")} from the bottom up${mark ? `; a dashed line at ${share(mark.value)} marks ${mark.label.toLowerCase()}` : ""}.`}
        className="mx-auto block overflow-visible"
        height={H}
        role="img"
        viewBox={`0 0 ${W} ${H}`}
        width={W}
      >
        <GlassVessel colors={layers.map((l) => l.color)} driver={driver} fractions={layers.map((l) => l.value / total)} g={g} />
        <g className="text-[12px]" data-fade="" style={{ "--d": "200ms" } as CSSProperties}>
          {[0, 25, 50, 75, 100].map((pct) => {
            const y = levelY(g, pct / 100);
            return (
              <g key={pct}>
                <line stroke="var(--ds-gray-alpha-500)" x1={g.x - 12} x2={g.x} y1={y} y2={y} />
                <text fill="var(--ds-gray-900)" textAnchor="end" x={g.x - 18} y={y + 4}>{pct}%</text>
              </g>
            );
          })}
        </g>
        <g data-fade="" style={{ "--d": "1500ms" } as CSSProperties}>
          {mark && markY !== null ? (
            <g>
              <line stroke="var(--ds-gray-800)" strokeDasharray="4 4" strokeWidth={1.5} x1={g.x + 2} x2={g.x + g.w - 2} y1={markY} y2={markY} />
              <text className="text-[13px]" fill="var(--ds-gray-900)" x={lx} y={placed[layers.length]}>
                {narrow ? (mark.shortLabel ?? "") : mark.label}{" "}
                <tspan fill="var(--ds-gray-1000)" fontWeight={650}>{share(mark.value)}</tspan>
              </text>
            </g>
          ) : null}
          {layers.map((l, i) => (
            <g key={l.label}>
              <path d={`M${g.x + g.w - 8} ${mids[i]} L${g.x + g.w + 2} ${mids[i]} L${lx - 4} ${placed[i] - 4}`} fill="none" stroke="var(--ds-gray-alpha-600)" />
              <circle cx={lx + 4} cy={placed[i] - 4.5} fill={l.color} r={4.5} />
              <text className="text-[13px]" fill="var(--ds-gray-900)" x={lx + 14} y={placed[i]}>
                {l.code ?? l.label} <tspan fill="var(--ds-gray-1000)" fontWeight={650}>{format(l.value)}</tspan>
              </text>
            </g>
          ))}
          <text className="text-[13px]" fill="var(--ds-gray-900)" textAnchor="middle" x={g.x + g.w / 2} y={Math.max(16, fillTop - 12)}>
            <tspan fill="var(--ds-gray-1000)" fontWeight={650}>{format(filled)}</tspan>
            {fillLabel ? ` ${fillLabel}` : ""}
          </text>
        </g>
      </svg>
    );
  }

  const tableData = table ?? {
    caption: label,
    columns: ["", "Count", "Share of the glass"],
    rows: [
      ...[...layers].reverse().map((l) => [l.label, format(l.value), share(l.value)]),
      ["Filled", format(filled), share(filled)],
      ...(mark ? [[mark.label, format(mark.value), share(mark.value)]] : []),
      ["Full glass", format(total), "100%"],
    ],
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} data-chart-motion={motionState(seen, reduced)} ref={ref}>
      <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-[clamp(44px,2rem+3.4vw,76px)] font-bold leading-none tracking-[-0.04em] tabular-nums text-[var(--ds-gray-1000)]" data-enter="">
            {headline ?? (
              <>
                {share(filled)}
                <small className="text-[0.42em] font-semibold tracking-[-0.02em] text-[var(--ds-gray-900)]"> full</small>
              </>
            )}
          </p>
          <div className="mt-2" data-enter="" style={{ "--d": "100ms" } as CSSProperties}>{children}</div>
          <ul className="mt-5 grid max-w-[28rem] gap-2.5 text-[14px] text-[var(--ds-gray-900)]" data-enter="" style={{ "--d": "200ms" } as CSSProperties}>
            {[...layers].reverse().map((l) => (
              <li className="grid grid-cols-[auto_minmax(0,1fr)_auto_3.6em] items-center gap-2.5 border-b border-[var(--ds-gray-alpha-200)] pb-2.5" key={l.label}>
                <ChartDot color={l.color} />
                <span>{l.label}</span>
                <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(l.value)}</b>
                <span className="text-right text-[12px] tabular-nums">{share(l.value)}</span>
              </li>
            ))}
            {mark ? (
              <li className="grid grid-cols-[auto_minmax(0,1fr)_auto_3.6em] items-center gap-2.5 border-b border-[var(--ds-gray-alpha-200)] pb-2.5">
                <span aria-hidden="true" className="w-3.5 border-t-2 border-dashed border-[var(--ds-gray-800)]" />
                <span>{mark.label}</span>
                <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(mark.value)}</b>
                <span className="text-right text-[12px] tabular-nums">{share(mark.value)}</span>
              </li>
            ) : null}
          </ul>
        </div>
        <div className="min-w-0" ref={glassRef}>
          {svg ?? <div style={{ height: 450 }} />}
        </div>
      </div>
      <ChartFoot note={note}>
        <NumbersTable caption={tableData.caption} columns={tableData.columns} rows={tableData.rows} />
      </ChartFoot>
    </div>
  );
}

export type VesselShelfItem = {
  value: number;
  /** The sentence after the number: "live on a single island group". */
  text: ReactNode;
  color: string;
  href?: string;
  /** The field or source, after the share. */
  note?: ReactNode;
};

const VIAL: Geometry = { x: 20, y: 8, w: 70, h: 186, r: 22 };

/** A shelf of small glasses, each holding one share of the same total. */
export function VesselShelf({
  className,
  format = formatCount,
  items,
  note,
  table,
  total,
  unitLabel = "items",
}: {
  className?: string;
  format?: (n: number) => string;
  items: readonly VesselShelfItem[];
  /** Extra words for the foot; the shelf always says what a full glass is and how slivers are drawn. */
  note?: ReactNode;
  table?: ChartTable;
  total: number;
  unitLabel?: string;
}) {
  const [ref, seen] = useFirstView<HTMLDivElement>(0.3);
  const onScreen = useOnScreen(ref);
  const reduced = useReducedMotion();
  const driver = useLiquid(seen && onScreen, reduced);
  const plain = (node: ReactNode) => (typeof node === "string" ? node.charAt(0).toUpperCase() + node.slice(1) : node);
  const tableData = table ?? {
    caption: `Shares of all ${format(total)} ${unitLabel}`,
    columns: ["", "Count", "Share"],
    rows: items.map((item) => [plain(item.text), format(item.value), formatShare(item.value, total)]),
  };

  return (
    <div className={cn("flex flex-col gap-5", className)} data-chart-motion={motionState(seen, reduced)} ref={ref}>
      <div className="relative grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 sm:before:absolute sm:before:inset-x-[-8px] sm:before:top-[196px] sm:before:h-px sm:before:bg-[var(--ds-gray-alpha-500)] sm:before:shadow-[0_6px_14px_-6px_rgb(0_0_0_/_0.3)]">
        {items.map((item, i) => (
          <div className="flex min-w-0 flex-col items-center gap-1 text-center" key={i}>
            <svg
              aria-label={`${formatShare(item.value, total)} full`}
              className="h-[164px] w-[92px] overflow-visible sm:h-[196px] sm:w-[110px]"
              role="img"
              viewBox="0 0 110 196"
            >
              <GlassVessel colors={[item.color]} driver={driver} fractions={[item.value / total]} g={VIAL} index={i} minPx={2} />
            </svg>
            <p className="mt-3 text-[26px] font-bold leading-tight tracking-[-0.02em] tabular-nums text-[var(--ds-gray-1000)]" data-enter="" style={{ "--d": `${200 + i * 80}ms` } as CSSProperties}>
              {item.href ? (
                <a className="underline decoration-[var(--ds-gray-alpha-500)] underline-offset-4 hover:decoration-current" href={item.href}>
                  {format(item.value)}
                </a>
              ) : (
                format(item.value)
              )}
            </p>
            <p className="max-w-[16ch] text-[14px] leading-snug text-[var(--ds-gray-900)]">{item.text}</p>
            <p className="text-[12px] text-[var(--ds-gray-900)]">
              {formatShare(item.value, total)}
              {item.note ? <> · {item.note}</> : null}
            </p>
          </div>
        ))}
      </div>
      <ChartFoot
        note={
          <>
            Each glass is all {format(total)} {unitLabel}. Levels under 2 px are drawn at 2 px so they stay visible.
            {note ? <> {note}</> : null}
          </>
        }
      >
        <NumbersTable caption={tableData.caption} columns={tableData.columns} rows={tableData.rows} />
      </ChartFoot>
    </div>
  );
}
