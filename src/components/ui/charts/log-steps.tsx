"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { logScale, stepRatio } from "@/lib/chart-scales";
import { logTicks } from "@/lib/dot-scale";
import {
  ChartDot,
  ChartFoot,
  NumbersTable,
  formatCount,
  motionState,
  useFirstView,
  useReducedMotion,
  useWidth,
} from "./chart-kit";

/**
 * Ordered steps on a log scale, drawn as a staircase: flat across each step, a riser between them, and on
 * every riser a small pill that says how much the step shrinks or grows ("÷9.3", "×33"). On first view a pen
 * walks the stairs from left to right. A log scale lets a step of 8,741 and a step of 5 sit on one chart; the
 * note under it says so. Values that are not on the scale can be listed beside it (`off`).
 */

export type LogStep = {
  label: string;
  /** A short code shown under the step on narrow screens: "LC", "EN". */
  code?: string;
  value: number;
  /** A CSS colour or var(--token) for the light under the step. */
  color?: string;
  /** Makes the count a link. */
  href?: string;
};

export type LogStepsOff = { label: string; value: number; color?: string };

const PEN_MS = 2300;

/** Splits a long name into two lines at the space nearest its middle. */
function twoLines(text: string): string[] {
  const mid = text.length / 2;
  let cut = -1;
  for (let i = 0; i < text.length; i++) if (text[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  return cut < 0 ? [text] : [text.slice(0, cut), text.slice(cut + 1)];
}

export function LogSteps({
  className,
  format = formatCount,
  height,
  label,
  note,
  off = [],
  offLabel = "Not on the scale:",
  steps,
  unitLabel = "items",
}: {
  className?: string;
  /** How a count is written; default 8,741. */
  format?: (value: number) => string;
  /** Plot height in px; default 400, 320 on narrow screens. */
  height?: number;
  /** What the steps count, for screen readers: "Species per IUCN status". */
  label: string;
  /** Where the numbers come from, for the line under the chart. */
  note?: string;
  off?: readonly LogStepsOff[];
  offLabel?: string;
  steps: readonly LogStep[];
  unitLabel?: string;
}) {
  const [frameRef, width] = useWidth<HTMLDivElement>();
  const [seenRef, seen] = useFirstView<HTMLDivElement>(0.3);
  const reduced = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const [progress, setProgress] = useState(0);
  const raf = useRef(0);

  // The pen: a clip opens left to right over PEN_MS, easing in and out, once.
  useEffect(() => {
    if (!seen || reduced) return;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / PEN_MS);
      setProgress(k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
      raf.current = k < 1 ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [seen, reduced]);

  const drawn = reduced ? 1 : progress;
  const narrow = width > 0 && width < 640;
  const H = height ?? (narrow ? 320 : 400);
  const values = steps.map((s) => Math.max(1, s.value));
  const lo = 10 ** Math.floor(Math.log10(Math.min(...values))), hi = 10 ** Math.ceil(Math.log10(Math.max(...values)) + 1e-9);
  const ticks = logTicks(lo, hi);
  const formatTick = (t: number) => (t >= 1000 ? `${formatCount(t / 1000)}k` : String(t));

  let plot = null;
  if (width > 0 && steps.length) {
    const padL = narrow ? 34 : 54, padR = 8, top = 48, base = H - (narrow ? 38 : 60);
    const y = logScale(lo, hi, base, top);
    const sw = (width - padL - padR) / steps.length, X = (i: number) => padL + i * sw;
    const yOf = (i: number) => y(values[i]);
    let d = `M${X(0)},${yOf(0)}`;
    steps.forEach((_, i) => { if (i) d += ` V${yOf(i)}`; d += ` H${X(i + 1)}`; });
    const penX = X(0) + drawn * (X(steps.length) - X(0));
    const penStep = Math.min(steps.length - 1, Math.max(0, Math.floor((penX - 0.5 - X(0)) / sw)));
    const nameFits = (text: string) => text.length * 7.2 < sw - 6;
    plot = (
      <svg aria-hidden="true" className="block overflow-visible" height={H} width={width}>
        <defs>
          {steps.map((s, i) => (
            <linearGradient id={`${uid}-f${i}`} key={i} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: s.color ?? "var(--ds-gray-700)", stopOpacity: 0.42 }} />
              <stop offset="1" style={{ stopColor: s.color ?? "var(--ds-gray-700)", stopOpacity: 0.04 }} />
            </linearGradient>
          ))}
          <clipPath id={`${uid}-draw`}>
            <rect height={H} width={Math.max(0, penX + 1)} x="0" y="0" />
          </clipPath>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line stroke="var(--ds-gray-alpha-300)" x1={padL} x2={width - padR} y1={y(t)} y2={y(t)} />
            <text fill="var(--ds-gray-900)" fontSize={12} textAnchor="end" x={padL - 8} y={y(t) + 4}>{formatTick(t)}</text>
          </g>
        ))}
        <g clipPath={`url(#${uid}-draw)`}>
          {steps.map((s, i) => (
            <rect fill={`url(#${uid}-f${i})`} height={base - yOf(i)} key={i} width={sw} x={X(i)} y={yOf(i)} />
          ))}
          <path d={d} fill="none" stroke="var(--ds-gray-1000)" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} />
        </g>
        {steps.map((s, i) => {
          const cx = X(i) + sw / 2, delay = { "--d": `${300 + i * 260}ms` } as React.CSSProperties;
          const count = (
            <text className={s.href ? "hover:underline" : undefined} fill="var(--ds-gray-1000)" fontSize={narrow ? 13.5 : 17} fontWeight={680} textAnchor="middle" x={cx} y={yOf(i) - 10}>
              {format(s.value)}
            </text>
          );
          const name = narrow ? [s.code ?? s.label] : nameFits(s.label) ? [s.label] : twoLines(s.label);
          return (
            <g data-enter="" key={s.label} style={delay}>
              {s.href ? <a href={s.href} tabIndex={-1}>{count}</a> : count}
              <text fill="var(--ds-gray-1000)" fontSize={narrow ? 12 : 13} fontWeight={600} textAnchor="middle" x={cx} y={base + 20}>
                {name.map((line, j) => <tspan dy={j ? 15 : 0} key={j} x={cx}>{line}</tspan>)}
              </text>
              {!narrow && s.code && name.length === 1 ? (
                <text fill="var(--ds-gray-900)" fontSize={12} textAnchor="middle" x={cx} y={base + 38}>{s.code}</text>
              ) : null}
            </g>
          );
        })}
        {narrow
          ? null
          : steps.slice(1).map((s, i) => {
              const text = stepRatio(steps[i].value, s.value);
              if (!text) return null;
              const my = (yOf(i) + yOf(i + 1)) / 2, w = text.length * 7.4 + 14;
              return (
                <g data-enter="" key={s.label} style={{ "--d": `${500 + (i + 1) * 260}ms` } as React.CSSProperties}>
                  <rect fill="var(--ds-background-100)" height={22} rx={11} stroke="var(--ds-gray-alpha-500)" width={w} x={X(i + 1) - w / 2} y={my - 11} />
                  <text fill="var(--ds-gray-900)" fontSize={12} fontWeight={560} textAnchor="middle" x={X(i + 1)} y={my + 4}>{text}</text>
                </g>
              );
            })}
        {drawn > 0 && drawn < 1 ? <circle cx={penX} cy={yOf(penStep)} fill="var(--ds-gray-1000)" opacity={0.9} r={4.5} /> : null}
      </svg>
    );
  }

  const summary = `${label}, on a log scale: ${steps.map((s, i) => `${s.label} ${format(s.value)}${i ? ` (${stepRatio(steps[i - 1].value, s.value)})` : ""}`).join(", ")}.`;

  return (
    <div className={cn("flex flex-col gap-3", className)} data-chart-motion={motionState(seen, reduced)} ref={seenRef}>
      <div className="w-full" ref={frameRef} role="img" aria-label={summary} style={{ minHeight: H }}>
        {plot}
      </div>
      {narrow && steps.some((s) => s.code) ? (
        <p className="text-[12px] leading-5 text-[var(--ds-gray-900)]">{steps.map((s) => `${s.code ?? ""} ${s.label}`.trim()).join(" · ")}</p>
      ) : null}
      {off.length ? (
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-[var(--ds-gray-900)]">
          <li>{offLabel}</li>
          {off.map((o) => (
            <li className="inline-flex items-center gap-1.5" key={o.label}>
              <ChartDot color={o.color} />
              {o.label}
              <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(o.value)}</b>
            </li>
          ))}
        </ul>
      ) : null}
      <ChartFoot note={`Log scale: each gridline is ten times the one below, so a short riser can still be a big drop.${note ? ` ${note}` : ""}`}>
        <NumbersTable
          caption={label}
          columns={["Step", unitLabel[0].toUpperCase() + unitLabel.slice(1), "Change from the step before"]}
          rows={[
            ...steps.map((s, i) => [
              s.href ? <a className="underline decoration-[var(--ds-gray-alpha-500)] underline-offset-2 hover:decoration-current" href={s.href}>{s.label}</a> : s.label,
              format(s.value),
              i ? stepRatio(steps[i - 1].value, s.value) || "–" : "–",
            ]),
            ...off.map((o) => [`${o.label} (not on the scale)`, format(o.value), "–"]),
          ]}
        />
      </ChartFoot>
    </div>
  );
}
