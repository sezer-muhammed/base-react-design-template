"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { along, niceScale } from "@/lib/data-display";
import { ChartFoot, NumbersTable, formatCount, motionState, useFirstView, useReducedMotion } from "./chart-kit";
import styles from "./dumbbell.module.css";

/**
 * Value against target, one row each: a ring for the target, a dot of light for the value, and the line between
 * them is the gap itself. Reads like "how far is each one from plan?" without two bars fighting for the eye.
 * On first view both marks slide out from zero and the gap draws in; still under reduced motion.
 * The numbers stay as text at the end of every row, so colour is never the only cue.
 */

export type DumbbellItem = {
  label: string;
  /** The measured value: the dot of light. */
  value: number;
  /** The plan or goal: the ring. */
  target: number;
  /** A CSS colour or var(--token) for this row's dot; the chart's `color` otherwise. */
  color?: string;
  /** Makes the label a link. */
  href?: string;
};

export function DumbbellChart({
  className,
  color = "var(--ds-blue-700)",
  format = formatCount,
  items,
  label,
  max,
  nameWidth = 48,
  note,
  targetLabel = "Planned",
  valueLabel = "Live",
}: {
  className?: string;
  /** The dots' colour; one row can override it. */
  color?: string;
  /** How a number is written in the rows, ticks and table. */
  format?: (value: number) => string;
  items: readonly DumbbellItem[];
  /** What the chart shows, for screen readers and the table: "Live versus planned requests". */
  label: string;
  /** The axis top; by default a round number just above the largest value or target. */
  max?: number;
  /** Width of the label column in px, so the rows and the axis line up. */
  nameWidth?: number;
  /** The quiet line under the chart: the unit, or where the numbers come from. */
  note?: string;
  targetLabel?: string;
  valueLabel?: string;
}) {
  const [ref, seen] = useFirstView<HTMLDivElement>(0.3);
  const reduced = useReducedMotion();
  const scale = niceScale(max ?? Math.max(0, ...items.flatMap((i) => [i.value, i.target])));
  const top = max ?? scale.max;
  const ticks = max ? niceScale(max).ticks.filter((t) => t <= max) : scale.ticks;

  return (
    <figure
      className={cn("m-0 min-w-0", className)}
      data-chart-motion={motionState(seen, reduced)}
      ref={ref}
      style={{ "--name-w": `${nameWidth}px` } as CSSProperties}
    >
      <ul className={styles.legend}>
        <li>
          <span aria-hidden="true" className={styles.ring} />
          {targetLabel}
        </li>
        <li>
          <span aria-hidden="true" className="light-dot" style={{ "--c": color } as CSSProperties} />
          {valueLabel}
        </li>
      </ul>
      <ul aria-label={label} className={styles.rows}>
        {items.map((item, i) => {
          const v = along(item.value, top);
          const t = along(item.target, top);
          return (
            <li
              aria-label={`${item.label}: ${format(item.value)} ${valueLabel.toLowerCase()} of ${format(item.target)} ${targetLabel.toLowerCase()}`}
              className={styles.row}
              key={item.label}
              style={{ "--c": item.color ?? color, "--d": `${i * 90}ms`, "--hi": Math.max(v, t), "--lo": Math.min(v, t), "--t": t, "--v": v } as CSSProperties}
            >
              <span aria-hidden={item.href ? undefined : true} className={styles.name}>
                {item.href ? <a href={item.href}>{item.label}</a> : item.label}
              </span>
              <span aria-hidden="true" className={styles.track}>
                <i className={styles.gap} />
                <i className={styles.target} />
                <i className={styles.value} />
              </span>
              <span aria-hidden="true" className={styles.num}>
                <b>{format(item.value)}</b>/{format(item.target)}
              </span>
            </li>
          );
        })}
      </ul>
      <div aria-hidden="true" className={styles.axis}>
        <span />
        <div className={styles.ticks}>
          {ticks.map((tick) => (
            <span key={tick} style={{ left: `${along(tick, top) * 100}%` }}>{format(tick)}</span>
          ))}
        </div>
        <span />
      </div>
      <ChartFoot className="mt-3" note={note}>
        <NumbersTable
          caption={label}
          columns={["", valueLabel, targetLabel, "Gap"]}
          rows={items.map((item) => [item.label, format(item.value), format(item.target), format(item.target - item.value)])}
        />
      </ChartFoot>
    </figure>
  );
}
