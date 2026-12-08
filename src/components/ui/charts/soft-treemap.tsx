"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { squarify, type Rect } from "@/lib/squarify";
import {
  ChartFoot,
  NEUTRAL_FILL,
  NumbersTable,
  formatCount,
  formatShare,
  motionState,
  useFirstView,
  useReducedMotion,
  useWidth,
} from "./chart-kit";
import styles from "./part-charts.module.css";

/**
 * SoftTreemap: a whole as soft-cornered rooms, each as large as its count (squarified, so rooms stay close to
 * square). Rooms can sit in named groups; an emphasised group glows with its colour. Big rooms carry a name,
 * the count and the share; smaller ones a short name or a code; the smallest only a colour, and the legend
 * under the map names every room. Unknown or coded parts are hatched instead of coloured.
 */

export type TreemapItem = {
  label: string;
  /** A shorter name for mid-sized rooms. */
  short?: string;
  /** A code for the smallest labelled rooms ("CR"). */
  code?: string;
  value: number;
  /** A CSS colour or var(--token). Leave it out (or set `hatched`) for unknown or coded parts. */
  color?: string;
  href?: string;
  /** A stronger tint and a full-colour rim. */
  emphasis?: boolean;
  /** Unknown, coded or "other": a neutral hatch instead of a colour. */
  hatched?: boolean;
};

export type TreemapGroup = {
  label: string;
  items: readonly TreemapItem[];
  /** The group glows softly with `color` (or its first coloured item's colour). */
  emphasis?: boolean;
  color?: string;
};

type Placed = TreemapItem & Rect & { index: number };

const GAP = 3; // half the gap between rooms
const defaultHeight = (width: number) => (width < 560 ? Math.round(width * 1.55) : Math.round(Math.min(480, width * 0.42)));

export function SoftTreemap({
  className,
  format = formatCount,
  groups,
  height = defaultHeight,
  items,
  label,
  legend = true,
  note,
  shareOf,
  unitLabel = "items",
}: {
  className?: string;
  format?: (value: number) => string;
  /** Rooms in named groups. Give either `groups` or `items`. */
  groups?: readonly TreemapGroup[];
  /** Height in px for a given width. Default: 0.42 × width (at most 480 px), 1.55 × width under 560 px. */
  height?: (width: number) => number;
  /** Rooms with no groups. */
  items?: readonly TreemapItem[];
  /** What the map shows, for screen readers and the table: "Species by IUCN status". */
  label: string;
  legend?: boolean;
  /** A line under the map: where the numbers come from, or what the hatch means. */
  note?: ReactNode;
  /** The whole a share is taken of. Default: the sum of every room. */
  shareOf?: number;
  /** What one counted thing is, plural: "species". */
  unitLabel?: string;
}) {
  const [frameRef, seen] = useFirstView<HTMLDivElement>(0.2);
  const [mapRef, width] = useWidth<HTMLDivElement>();
  const reduced = useReducedMotion();
  const list: readonly TreemapGroup[] = groups ?? [{ label, items: items ?? [] }];
  const grouped = Boolean(groups);
  const allItems = list.flatMap((g) => g.items);
  const total = allItems.reduce((s, i) => s + Math.max(0, i.value), 0);
  const whole = shareOf ?? total;
  const H = width ? Math.max(120, height(width)) : 0;

  const rooms: ReactNode[] = [];
  if (width && total) {
    let n = 0;
    const tops = grouped
      ? squarify(list.map((g, i) => ({ g, i, value: g.items.reduce((s, it) => s + Math.max(0, it.value), 0) })), { x: 0, y: 0, w: width, h: H })
      : [{ g: list[0], i: 0, value: total, x: 0, y: 0, w: width, h: H }];
    tops.forEach((top) => {
      const g = top.g;
      const head = grouped && top.w > 150 && top.h > 120 ? 28 : 0, pad = grouped ? 6 : 0;
      if (grouped) {
        const glow = g.color ?? g.items.find((it) => it.color && !it.hatched)?.color ?? NEUTRAL_FILL;
        rooms.push(
          <div
            className={cn(styles.group, "absolute rounded-[12px]")}
            data-emphasis={g.emphasis ? "" : undefined}
            data-fade=""
            key={`g-${top.i}`}
            style={{ "--c": glow, "--d": `${50 + top.i * 60}ms`, height: top.h - 2 * GAP, left: top.x + GAP, top: top.y + GAP, width: top.w - 2 * GAP } as CSSProperties}
          >
            {head ? (
              <span className="absolute inset-x-3 top-1.5 truncate text-[13px] text-[var(--ds-gray-900)]">
                {g.label} · <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(top.value)}</b>
              </span>
            ) : null}
          </div>,
        );
      }
      const inner = {
        x: top.x + GAP + pad,
        y: top.y + GAP + (head || pad),
        w: top.w - 2 * GAP - 2 * pad,
        h: top.h - 2 * GAP - (head || pad) - pad,
      };
      squarify(g.items.map((it, index) => ({ ...it, index })), inner).forEach((r) => {
        rooms.push(<Room format={format} key={`r-${top.i}-${r.index}`} order={n++} r={r as Placed} unitLabel={unitLabel} whole={whole} />);
      });
    });
  }

  const rows = list.flatMap((g) =>
    g.items.map((it) => [grouped ? `${it.label} (${g.label})` : it.label, format(it.value), formatShare(it.value, whole)] as const),
  );

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)} data-chart-motion={motionState(seen, reduced)} ref={frameRef}>
      <div aria-label={`${label}, area by count: ${allItems.map((it) => `${it.label} ${format(it.value)}`).join(", ")}.`} className="relative w-full" ref={mapRef} role="group" style={{ height: H || defaultHeight(360) }}>
        {rooms}
      </div>
      {legend ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[var(--ds-gray-900)]">
          {allItems.map((it, i) => (
            <li className="inline-flex items-center gap-1.5" key={`${it.label}-${i}`}>
              <span
                aria-hidden="true"
                className={cn(styles.swatch, "inline-block size-3 shrink-0 rounded-[4px]")}
                data-hatched={it.hatched || !it.color ? "" : undefined}
                style={{ "--c": it.color ?? NEUTRAL_FILL } as CSSProperties}
              />
              {it.label}
              {it.code && it.code.length <= 4 && it.code !== it.label ? <span className="text-[var(--ds-gray-900)]">({it.code})</span> : null}
              <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(it.value)}</b>
            </li>
          ))}
        </ul>
      ) : null}
      <ChartFoot note={note}>
        <NumbersTable caption={label} columns={["Part", unitLabel[0].toUpperCase() + unitLabel.slice(1), "Share"]} rows={[...rows, ["All", format(total), formatShare(total, whole)]]} />
      </ChartFoot>
    </div>
  );
}

function Room({ format, order, r, unitLabel, whole }: { format: (v: number) => string; order: number; r: Placed; unitLabel: string; whole: number }) {
  const w = r.w - 2 * GAP, h = r.h - 2 * GAP;
  if (w <= 0 || h <= 0) return null;
  const size = w > 130 && h > 62 ? "big" : w > 38 && h > 40 ? "mid" : w > 90 && h >= 20 ? "line" : "tiny";
  const name = `${r.label}: ${format(r.value)} ${unitLabel}, ${formatShare(r.value, whole)}`;
  const content =
    size === "big" ? (
      <>
        <span className="truncate text-[13px] font-medium leading-tight text-[var(--ds-gray-1000)]">{r.label}</span>
        <span className="text-[22px] font-bold leading-tight tracking-[-0.02em] tabular-nums text-[var(--ds-gray-1000)] max-sm:text-[18px]">
          {format(r.value)}
          <small className="ml-1.5 text-[12px] font-medium tracking-normal text-[var(--ds-gray-900)]">{formatShare(r.value, whole)}</small>
        </span>
      </>
    ) : size === "mid" ? (
      <>
        <span className="truncate text-[12px] font-medium leading-tight text-[var(--ds-gray-1000)]">{w > 96 ? r.short ?? r.label : r.code ?? r.short ?? ""}</span>
        <span className="truncate text-[15px] font-bold leading-tight tabular-nums text-[var(--ds-gray-1000)]">{format(r.value)}</span>
      </>
    ) : size === "line" ? (
      <span className="truncate text-[12px] font-medium text-[var(--ds-gray-1000)]">
        {r.code ?? r.short ?? r.label} <b className="font-bold tabular-nums">{format(r.value)}</b>
      </span>
    ) : null;
  const props = {
    "aria-label": name,
    className: cn(
      styles.room,
      "absolute flex flex-col overflow-hidden rounded-[12px] no-underline outline-none focus-visible:shadow-[var(--ds-focus-ring)]",
      size === "big" && "justify-end gap-0.5 px-2.5 py-2",
      size === "mid" && "justify-end px-2 py-1.5",
      size === "line" && "justify-center px-2.5",
    ),
    "data-emphasis": r.emphasis ? "" : undefined,
    "data-fade": "",
    "data-hatched": r.hatched || !r.color ? "" : undefined,
    style: { "--c": r.color ?? NEUTRAL_FILL, "--d": `${150 + order * 60}ms`, height: h, left: r.x + GAP, top: r.y + GAP, width: w } as CSSProperties,
    title: name,
  };
  return r.href ? <a {...props} href={r.href}>{content}</a> : <div role="img" {...props}>{content}</div>;
}
