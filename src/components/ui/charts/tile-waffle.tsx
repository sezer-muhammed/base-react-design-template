"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { allocateTotal } from "@/lib/chart-scales";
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
} from "./chart-kit";
import type { ChartTable } from "./chart-kit";

/**
 * TileWaffle: a whole as a hundred big rounded tiles (or `tiles`), each one per cent. Tiles are split by the
 * largest-remainder method so they always add up; a group smaller than half a tile gets none, and the note
 * says so. Pressing a legend row lights that group's tiles and dims the rest.
 * ShareWaffle: one share of a total as a small 10 × 10 waffle beside its number and sentence.
 *
 * Tiles are colour as light: a soft tint with a fine rim, stronger for the emphasised groups, glowing a little
 * at night. A tile's short code (when given) sits on it in neutral ink, so colour is never the only cue.
 */

export type WaffleGroup = {
  label: string;
  value: number;
  /** A CSS colour or var(--token). Leave it out for a neutral group. */
  color?: string;
  /** A short code written on the group's tiles and swatch, e.g. "VU". */
  code?: string;
  /** Stronger tint and rim: the groups the chart is about. */
  emphasis?: boolean;
  /** A small heading above this group's legend rows, shown where it changes ("Threatened"). */
  section?: string;
};

const listNames = (a: readonly string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

function tileStyle(color: string | undefined, emphasis: boolean | undefined, strength = 1): CSSProperties {
  const c = color ?? NEUTRAL_FILL;
  return {
    "--c": c,
    background: tint(c, (emphasis ? 34 : 16) * strength),
    boxShadow: `inset 0 0 0 1.5px ${emphasis ? c : tint(c, 55)}`,
  } as CSSProperties;
}

export function TileWaffle({
  children,
  className,
  columns = 10,
  format = formatCount,
  groups,
  label,
  note,
  table,
  tiles = 100,
  unitLabel = "items",
}: {
  /** The words beside the waffle: a title and a sentence. The legend follows them. */
  children?: ReactNode;
  className?: string;
  columns?: number;
  format?: (n: number) => string;
  groups: readonly WaffleGroup[];
  /** What the tiles are, for screen readers: "Assessed species by IUCN status". */
  label: string;
  /** Where the numbers come from, and anything kept out of the grid. */
  note?: ReactNode;
  table?: ChartTable;
  tiles?: number;
  /** What one item is, plural: "species", "projects". */
  unitLabel?: string;
}) {
  const [ref, seen] = useFirstView<HTMLDivElement>(0.25);
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const total = groups.reduce((sum, g) => sum + Math.max(0, g.value), 0);
  const counts = allocateTotal(groups.map((g) => g.value), tiles);
  const per = total / tiles;
  const dominant = counts.indexOf(Math.max(...counts));
  const missing = groups.filter((g, i) => g.value > 0 && !counts[i]).map((g) => `${g.label} (${format(g.value)})`);

  const cells: { g: number; i: number }[] = [];
  counts.forEach((n, g) => { for (let k = 0; k < n; k++) cells.push({ g, i: cells.length }); });

  const press = (g: number) => {
    setTouched(true);
    setPressed((current) => (current === g ? null : g));
  };

  const tableData = table ?? {
    caption: `${label}, as tiles`,
    columns: ["", "Count", "Share", "Tiles"],
    rows: groups.map((g, i) => [g.label, format(g.value), formatShare(g.value, total), String(counts[i])]),
  };

  return (
    <div className={cn("flex flex-col gap-5", className)} data-chart-motion={motionState(seen, reduced)} ref={ref}>
      <div className="grid items-center gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <div
          aria-label={`${tiles} tiles, each about ${format(per)} ${unitLabel}: ${groups.map((g, i) => `${g.label} ${counts[i]}`).join(", ")}.`}
          className="grid w-full max-w-[460px] gap-[clamp(3px,0.8vw,7px)]"
          role="img"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {cells.map(({ g, i }) => {
            const group = groups[g], r = Math.floor(i / columns), c = i % columns, dim = pressed !== null && pressed !== g;
            return (
              <span
                aria-hidden="true"
                className={cn(
                  "grid aspect-square place-items-center rounded-[28%] text-[12px] font-semibold leading-none text-[var(--ds-gray-1000)]",
                  group.emphasis && "dark:shadow-[inset_0_0_0_1.5px_var(--c),0_0_16px_color-mix(in_srgb,var(--c)_40%,transparent)]",
                )}
                data-pop=""
                key={i}
                style={{
                  ...tileStyle(group.color, group.emphasis),
                  "--d": touched ? "0ms" : `${Math.round((r + c) * 45 + 50)}ms`,
                  opacity: dim ? 0.22 : undefined,
                } as CSSProperties}
              >
                {g !== dominant && group.code && columns <= 12 ? group.code : null}
              </span>
            );
          })}
        </div>

        <div className="min-w-0">
          {children}
          <ul className="mt-5 grid max-w-[30rem] gap-0.5">
            {groups.map((g, i) => (
              <li key={g.label}>
                {g.section && g.section !== groups[i - 1]?.section ? (
                  <p className="px-2.5 pb-0.5 pt-3 text-[12px] text-[var(--ds-gray-900)]">{g.section}</p>
                ) : null}
                <button
                  aria-pressed={pressed === i}
                  className="grid w-full grid-cols-[20px_minmax(0,1fr)_auto_4.6em] items-center gap-3 rounded-[7px] px-2.5 py-2 text-left text-[14px] text-[var(--ds-gray-900)] outline-none transition-colors hover:bg-[var(--ds-gray-alpha-100)] hover:text-[var(--ds-gray-1000)] focus-visible:shadow-[var(--ds-focus-ring)] aria-pressed:bg-[var(--ds-gray-alpha-200)] aria-pressed:text-[var(--ds-gray-1000)]"
                  onClick={() => press(i)}
                  type="button"
                >
                  <span aria-hidden="true" className="size-5 rounded-[6px]" style={tileStyle(g.color, g.emphasis)} />
                  <span className="min-w-0">
                    {g.label}
                    {g.code ? <span className="sr-only"> ({g.code})</span> : null}
                  </span>
                  <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(g.value)}</b>
                  <span className="text-right text-[12px] tabular-nums text-[var(--ds-gray-900)]">
                    {counts[i]} {counts[i] === 1 ? "tile" : "tiles"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-[30rem] text-[12px] leading-5 text-[var(--ds-gray-900)]">
            Each tile is {tiles === 100 ? "one per cent" : `1/${tiles}`} of the {format(total)} {unitLabel}, about {format(per)}. Tiles are rounded so
            they add up to {tiles}.
            {missing.length ? ` ${listNames(missing)} ${missing.length > 1 ? "are" : "is"} smaller than half a tile, so ${missing.length > 1 ? "they have" : "it has"} none.` : ""} Press a row to light
            its tiles.
          </p>
        </div>
      </div>
      <ChartFoot note={note}>
        <NumbersTable caption={tableData.caption} columns={tableData.columns} rows={tableData.rows} />
      </ChartFoot>
    </div>
  );
}

/** One share of a total as a small 10 × 10 waffle, with its number and sentence. */
export function ShareWaffle({
  className,
  color,
  format = formatCount,
  href,
  note,
  text,
  total,
  value,
}: {
  className?: string;
  color: string;
  format?: (n: number) => string;
  href?: string;
  /** The field or source, after the share: "island_endemic". */
  note?: ReactNode;
  /** The sentence after the number: "live on a single island group". */
  text: ReactNode;
  total: number;
  value: number;
}) {
  const [ref, seen] = useFirstView<HTMLDivElement>(0.25);
  const reduced = useReducedMotion();
  const on = allocateTotal([value, Math.max(0, total - value)], 100)[0];
  return (
    <div className={cn("grid grid-cols-[minmax(0,132px)_minmax(0,1fr)] items-end gap-4", className)} data-chart-motion={motionState(seen, reduced)} ref={ref}>
      <div aria-label={`${on} of 100 tiles: ${formatShare(value, total)}`} className="grid grid-cols-10 gap-[3px]" role="img">
        {Array.from({ length: 100 }, (_, i) => {
          const lit = i < on;
          return (
            <span
              aria-hidden="true"
              className={cn("aspect-square rounded-[30%]", lit && "dark:shadow-[inset_0_0_0_1px_var(--c),0_0_8px_color-mix(in_srgb,var(--c)_45%,transparent)]")}
              data-pop=""
              key={i}
              style={{
                "--c": color,
                "--d": `${Math.round((Math.floor(i / 10) + (i % 10)) * 30)}ms`,
                background: lit ? tint(color, 60) : tint(NEUTRAL_FILL, 14),
                boxShadow: `inset 0 0 0 1px ${lit ? color : tint(NEUTRAL_FILL, 30)}`,
              } as CSSProperties}
            />
          );
        })}
      </div>
      <div className="min-w-0">
        <p className="text-[28px] font-bold leading-tight tracking-[-0.02em] tabular-nums text-[var(--ds-gray-1000)]">
          {href ? (
            <a className="underline decoration-[var(--ds-gray-alpha-500)] underline-offset-4 hover:decoration-current" href={href}>
              {format(value)}
            </a>
          ) : (
            format(value)
          )}
        </p>
        <p className="text-[14px] leading-snug text-[var(--ds-gray-900)]">{text}</p>
        <p className="mt-1 text-[12px] text-[var(--ds-gray-900)]">
          {formatShare(value, total)}, {on} {on === 1 ? "tile" : "tiles"}
          {note ? <> · {note}</> : null}
        </p>
      </div>
    </div>
  );
}
