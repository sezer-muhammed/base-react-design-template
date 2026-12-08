"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  ChartDot,
  ChartFoot,
  formatCount,
  formatShare,
  motionState,
  NumbersTable,
  useFirstView,
  useReducedMotion,
  type ChartTable,
} from "./chart-kit";

/**
 * SentenceStat: one number carried by a sentence ("1,292 bird species are threatened with extinction."), a
 * quiet hairline bar that shows the same number as a share of the whole, and a legend with the exact counts.
 * SentenceCards: a few short sentences that each start with their number, with a thin meter for the share.
 *
 * Segments with a colour are drawn in it (colour as light); segments without one stay quiet grey, so the
 * coloured part is what the eye finds. The legend names every segment, so colour is never the only cue.
 */

export type SentenceSegment = {
  label: string;
  value: number;
  /** A CSS colour or var(--token). Leave it out for the quiet, uncoloured part of the whole. */
  color?: string;
  /** The segments the sentence is about. The leading run of them gets the bracket above the bar. */
  emphasis?: boolean;
};


const QUIET = ["var(--ds-gray-alpha-500)", "var(--ds-gray-alpha-400)"];

/** Quiet segments alternate between two greys, so neighbours stay apart without colour. */
function segmentFills(segments: readonly SentenceSegment[]) {
  let q = 0;
  return segments.map((s) => (s.color ? { fill: s.color, quiet: false } : { fill: QUIET[q++ % 2], quiet: true }));
}

export function SentenceStat({
  bracketLabel,
  className,
  endLabel,
  format = formatCount,
  kicker,
  kickerColor,
  label,
  lede,
  note,
  segments,
  sentence,
  startLabel,
  table,
  value,
}: {
  /** The words after the bracketed count, e.g. "threatened" gives "1,292 threatened". */
  bracketLabel?: string;
  className?: string;
  /** Captions under the bar's two ends. */
  endLabel?: ReactNode;
  format?: (n: number) => string;
  /** A short line above the sentence: what the number is about. */
  kicker?: ReactNode;
  kickerColor?: string;
  /** What the bar shows, for screen readers: "Assessed species by IUCN status". */
  label: string;
  /** One or two sentences that put the number in proportion. */
  lede?: ReactNode;
  /** Where the numbers come from, or how they were counted. */
  note?: ReactNode;
  segments: readonly SentenceSegment[];
  /** The rest of the sentence after the number. */
  sentence: ReactNode;
  startLabel?: ReactNode;
  /** The exact values; by default one row per segment with its share of the bar. */
  table?: ChartTable;
  value: number;
}) {
  const [ref, seen] = useFirstView<HTMLDivElement>(0.25);
  const reduced = useReducedMotion();
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const fills = segmentFills(segments);
  const lead = [];
  for (const s of segments) {
    if (!s.emphasis) break;
    lead.push(s);
  }
  const leadSum = lead.reduce((sum, s) => sum + s.value, 0);
  const tableData = table ?? {
    caption: label,
    columns: ["", "Count", "Share"],
    rows: [...segments.map((s) => [s.label, format(s.value), formatShare(s.value, total, 1)]), ["All", format(total), "100%"]],
  };

  return (
    <div className={cn("flex flex-col gap-5", className)} data-chart-motion={motionState(seen, reduced)} ref={ref}>
      <div className="flex flex-col gap-3">
        {kicker ? (
          <p className="flex items-center gap-2 text-[13px] font-medium text-[var(--ds-gray-900)]" data-enter="">
            {kickerColor ? <ChartDot color={kickerColor} /> : null}
            {kicker}
          </p>
        ) : null}
        <p
          className="max-w-[18ch] text-balance text-[clamp(30px,1.1rem+3.4vw,56px)] font-semibold leading-[1.04] tracking-[-0.03em] text-[var(--ds-gray-1000)]"
          data-enter=""
          style={{ "--d": "80ms" } as CSSProperties}
        >
          <span className="whitespace-nowrap font-bold tabular-nums">{format(value)}</span> {sentence}
        </p>
        {lede ? (
          <p className="max-w-[40rem] text-[15px] leading-7 max-sm:leading-6 text-[var(--ds-gray-900)] [&_b]:font-semibold [&_b]:text-[var(--ds-gray-1000)]" data-enter="" style={{ "--d": "180ms" } as CSSProperties}>
            {lede}
          </p>
        ) : null}
      </div>

      <div className="mt-2" data-enter="" style={{ "--d": "260ms" } as CSSProperties}>
        {lead.length && total ? (
          <div aria-hidden="true" className="relative h-7" data-fade="" style={{ "--d": "1100ms" } as CSSProperties}>
            <span className="absolute bottom-2 left-0 inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-[var(--ds-gray-900)]">
              <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(leadSum)}</b>
              {bracketLabel}
            </span>
            <i
              className="absolute bottom-0 left-0 h-1.5 rounded-t-[4px] border-[1.5px] border-b-0 border-[var(--ds-gray-alpha-600)]"
              style={{ width: `max(14px, ${(100 * leadSum) / total}%)` }}
            />
          </div>
        ) : null}
        <div
          aria-label={`${label}: ${segments.map((s) => `${s.label} ${format(s.value)}`).join(", ")}, of ${format(total)}.`}
          className="flex h-4 gap-[2px] max-sm:h-[18px]"
          role="img"
        >
          {segments.map((s, i) =>
            s.value > 0 ? (
              <i
                className={cn(
                  "block h-full first:rounded-l-[7px] last:rounded-r-[7px]",
                  fills[i].quiet ? "shadow-[inset_0_0_0_1px_var(--ds-gray-alpha-400)]" : "dark:shadow-[0_0_14px_color-mix(in_srgb,var(--c)_50%,transparent)]",
                )}
                data-grow=""
                key={s.label}
                style={{ "--c": fills[i].fill, "--d": `${350 + i * 70}ms`, background: "var(--c)", flex: `${s.value} 1 0px`, minWidth: 3 } as CSSProperties}
              />
            ) : null,
          )}
        </div>
        {startLabel || endLabel ? (
          <div className="mt-2 flex justify-between gap-3 text-[12px] text-[var(--ds-gray-900)]">
            <span>{startLabel}</span>
            <span className="text-right">{endLabel}</span>
          </div>
        ) : null}
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[var(--ds-gray-900)]" data-enter="" style={{ "--d": "400ms" } as CSSProperties}>
        {segments.map((s, i) => (
          <li className="inline-flex items-center gap-2" key={s.label}>
            {fills[i].quiet ? (
              <span aria-hidden="true" className="inline-block h-1.5 w-3.5 rounded-[3px] shadow-[inset_0_0_0_1px_var(--ds-gray-alpha-400)]" style={{ background: fills[i].fill }} />
            ) : (
              <ChartDot color={s.color} />
            )}
            <span>{s.label}</span>
            <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(s.value)}</b>
          </li>
        ))}
      </ul>

      <ChartFoot note={note}>
        <NumbersTable caption={tableData.caption} columns={tableData.columns} rows={tableData.rows} />
      </ChartFoot>
    </div>
  );
}

export type SentenceCard = {
  /** The number the sentence starts with. */
  value: number;
  /** The rest of the sentence: "live on a single island group." */
  text: ReactNode;
  /** A quieter follow-up sentence. */
  sub?: ReactNode;
  /** Where the number links to, e.g. the list it counts. */
  href?: string;
  /** The meter's colour. */
  color?: string;
  /** What the share is of, or the field it comes from; shown after the share. */
  note?: ReactNode;
};

/** Short sentences that each start with their number; a thin meter shows the share of `total`. */
export function SentenceCards({
  className,
  format = formatCount,
  items,
  table,
  total,
}: {
  className?: string;
  format?: (n: number) => string;
  items: readonly SentenceCard[];
  /** The exact values; by default one row per card with its share of `total`. */
  table?: ChartTable | false;
  total: number;
}) {
  const [ref, seen] = useFirstView<HTMLDivElement>(0.2);
  const reduced = useReducedMotion();
  const plain = (node: ReactNode) => (typeof node === "string" ? node.replace(/\.$/, "") : node);
  const tableData =
    table === false
      ? null
      : table ?? {
          caption: "The numbers behind the sentences",
          columns: ["", "Count", "Share"],
          rows: items.map((item) => [plain(item.text), format(item.value), formatShare(item.value, total)]),
        };

  return (
    <div className={cn("flex flex-col gap-3", className)} data-chart-motion={motionState(seen, reduced)} ref={ref}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item, i) => (
          <article
            className="flex min-w-0 flex-col gap-2.5 rounded-[8px] border border-[var(--ds-gray-alpha-300)] p-4 max-sm:p-3"
            data-enter=""
            key={i}
            style={{ "--d": `${i * 90}ms` } as CSSProperties}
          >
            <p className="text-[15px] leading-snug text-[var(--ds-gray-900)] max-sm:text-[14px]">
              <b className="mb-0.5 block text-[28px] font-bold leading-tight tracking-[-0.02em] tabular-nums text-[var(--ds-gray-1000)] max-sm:text-[22px]">
                {item.href ? (
                  <a className="underline decoration-[var(--ds-gray-alpha-500)] underline-offset-4 hover:decoration-current" href={item.href}>
                    {format(item.value)}
                  </a>
                ) : (
                  format(item.value)
                )}
              </b>
              {item.text}
              {item.sub ? <span className="text-[var(--ds-gray-900)]"> {item.sub}</span> : null}
            </p>
            <div aria-label={`${formatShare(item.value, total)} of ${format(total)}`} className="mt-auto h-1 overflow-hidden rounded-full bg-[var(--ds-gray-alpha-200)]" role="img">
              <i
                className="block h-full rounded-full dark:shadow-[0_0_10px_color-mix(in_srgb,var(--c)_60%,transparent)]"
                data-grow=""
                style={{ "--c": item.color ?? "var(--ds-gray-600)", "--d": `${300 + i * 90}ms`, background: "var(--c)", width: `${Math.max(0.6, (100 * item.value) / (total || 1))}%` } as CSSProperties}
              />
            </div>
            <p className="text-[12px] text-[var(--ds-gray-900)]">
              {formatShare(item.value, total)} of {format(total)}
              {item.note ? <> · {item.note}</> : null}
            </p>
          </article>
        ))}
      </div>
      {tableData ? <NumbersTable caption={tableData.caption} columns={tableData.columns} rows={tableData.rows} /> : null}
    </div>
  );
}
