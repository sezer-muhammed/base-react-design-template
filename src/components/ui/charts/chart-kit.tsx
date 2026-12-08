"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { Table2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { subscribeTheme } from "@/lib/theme";

/**
 * What every chart in components/ui/charts shares: first-view and on-screen hooks, reduced motion, a measured
 * width, the light-coloured dot, and the "Show the numbers" table. Text stays neutral; colour reaches a chart
 * only as a fill, a stroke or a glow.
 *
 * Entrance motion is CSS (globals.css, "Charts"): put data-chart-motion="hidden" | "shown" on the chart's
 * root and data-enter (rise), data-grow (grow from the left), data-pop (scale in) or data-fade on the parts,
 * with --d for the delay. Under reduced motion the parts are simply there.
 */

export { formatCount, formatShare } from "@/lib/chart-scales";

/** A colour at `percent` strength over whatever is behind it; works with var(--token) colours too. */
export const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/** The neutral fill for things of no known kind ("not assessed", "not triaged"). */
export const NEUTRAL_FILL = "var(--ds-gray-600)";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** True when the reader asked for less motion. False on the server. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** True from the first time `threshold` of the element is on screen, then stays true. */
export function useFirstView<T extends Element>(threshold = 0.2): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        setSeen(true);
      }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, seen]);
  return [ref, seen];
}

/** True while the element overlaps the viewport and the tab is visible: run loops only then. */
export function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let inView = false;
    const update = () => setOnScreen(inView && !document.hidden);
    const io = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, [ref]);
  return onScreen;
}

/** The element's content width in px, kept up to date (0 before the first measure). */
export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** A number that changes whenever the shown theme may have changed; redraw canvases on it. */
export function useThemeVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => subscribeTheme(() => setVersion((v) => v + 1)), []);
  return version;
}

/** "hidden" until the chart has been seen, then "shown"; always "shown" under reduced motion. */
export function motionState(seen: boolean, reduced: boolean) {
  return seen || reduced ? "shown" : "hidden";
}

/** A CSS colour for canvas: var(--token) is read from the element's computed style. */
export function resolveColor(el: Element, color: string) {
  const name = /^var\((--[\w-]+)\)$/.exec(color.trim())?.[1];
  return name ? getComputedStyle(el).getPropertyValue(name).trim() || "#888" : color;
}

/** A small round signal in a chart's legend: a filled dot, or a ring for `hollow`. Glows in dark mode. */
export function ChartDot({ className, color, hollow, size = 8 }: { className?: string; color?: string; hollow?: boolean; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn("chart-dot inline-block shrink-0 rounded-full", className)}
      data-hollow={hollow ? "" : undefined}
      style={{ "--c": color ?? NEUTRAL_FILL, height: size, width: size } as CSSProperties}
    />
  );
}

export type NumbersColumn = string | { label: string; align?: "start" | "end" };

/** What a chart puts in its "Show the numbers" table, when it is given one instead of its own. */
export type ChartTable = {
  caption: string;
  columns: readonly NumbersColumn[];
  rows: readonly (readonly ReactNode[])[];
};

/**
 * "Show the numbers": the exact values behind a chart, in a table that opens in place. The first cell of
 * each row is its header; the other columns line up on the right.
 */
export function NumbersTable({
  caption,
  className,
  columns,
  rows,
  summary = "Show the numbers",
}: {
  caption: string;
  className?: string;
  columns: readonly NumbersColumn[];
  rows: readonly (readonly ReactNode[])[];
  summary?: string;
}) {
  const cols = columns.map((c, i) => (typeof c === "string" ? { label: c, align: i ? "end" : "start" } : { align: i ? "end" : "start", ...c }));
  return (
    <details className={cn("text-[13px]", className)}>
      <summary className="inline-flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-[6px] px-1.5 py-1 font-medium text-[var(--ds-gray-900)] outline-none hover:bg-[var(--ds-gray-alpha-100)] hover:text-[var(--ds-gray-1000)] focus-visible:shadow-[var(--ds-focus-ring)] [&::-webkit-details-marker]:hidden">
        <Table2 aria-hidden="true" className="size-3.5" />
        {summary}
      </summary>
      <div className="mt-2 max-w-full overflow-x-auto">
        <table className="min-w-[min(100%,360px)] border-collapse tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {cols.map((c) => (
                <th className={cn("border-b border-[var(--ds-gray-alpha-300)] py-1.5 pr-4 font-medium text-[var(--ds-gray-900)]", c.align === "end" ? "text-right" : "text-left")} key={c.label} scope="col">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th className="border-b border-[var(--ds-gray-alpha-200)] py-1.5 pr-4 text-left font-normal text-[var(--ds-gray-900)]" key={i} scope="row">{cell}</th>
                  ) : (
                    <td className={cn("border-b border-[var(--ds-gray-alpha-200)] py-1.5 pr-4 text-[var(--ds-gray-1000)]", cols[i]?.align === "start" ? "text-left" : "text-right")} key={i}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** The quiet line under a chart: where the numbers come from or how the chart bends them, then the table. */
export function ChartFoot({ children, className, note }: { children?: ReactNode; className?: string; note?: ReactNode }) {
  return (
    <div className={cn("flex flex-col items-start gap-1.5 border-t border-[var(--ds-gray-alpha-300)] pt-3", className)}>
      {note ? <p className="max-w-[72ch] text-[12px] leading-5 text-[var(--ds-gray-900)]">{note}</p> : null}
      {children}
    </div>
  );
}
