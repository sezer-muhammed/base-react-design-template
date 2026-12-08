"use client";

import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { biggestMistake, inkIsDark, inkLevel, matrixStats, rowShare, shareDot } from "@/lib/data-display";
import { useFirstView, useReducedMotion } from "@/components/ui/charts/chart-kit";
import styles from "./confusion-matrix.module.css";

/**
 * A confusion matrix: rows are the actual class, columns the prediction. Three looks of the same table:
 * - "dot" (default): neutral cells, a dot that grows with the cell's share of its row; red light only on
 *   the mistakes.
 * - "ink": no hue at all; the darker a cell, the bigger its share of the row; the right calls are ringed.
 * - "bubble": no boxes, bubbles; hover, focus or tap one and a sentence says what it means.
 * Every look keeps the counts as text, so colour is never the only cue.
 */
export type ConfusionMatrixVariant = "dot" | "ink" | "bubble";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function InteractiveConfusionMatrix({
  ariaLabel = "Confusion matrix",
  caption,
  className,
  labels,
  matrix,
  variant = "dot",
}: {
  ariaLabel?: string;
  /** The sentence under the matrix. By default it counts the right calls and says how to read the look. */
  caption?: string;
  className?: string;
  /** Kept for compatibility; the matrix now sizes itself to its content. */
  height?: number;
  labels: string[];
  matrix: number[][];
  variant?: ConfusionMatrixVariant;
}) {
  const [ref, seenOnce] = useFirstView<HTMLDivElement>(0.3);
  const reduced = useReducedMotion();
  const seen = seenOnce || reduced;
  const stats = matrixStats(matrix);

  if (!labels.length || !matrix.length || stats.total === 0) {
    return (
      <div
        aria-label={ariaLabel}
        className="grid h-[180px] w-full place-items-center rounded-[10px] border border-[var(--ds-gray-alpha-300)] text-[12px] text-[var(--ds-gray-900)]"
        role="img"
      >
        No data
      </div>
    );
  }

  const n = labels.length;
  const right = `Rows are the actual class, columns the prediction. ${stats.correct.toLocaleString("en-US")} of ${stats.total.toLocaleString("en-US")} right (${pct(stats.correct / stats.total)}).`;
  const how =
    variant === "ink"
      ? "The more ink in a cell, the bigger its share of the row."
      : variant === "bubble"
        ? "Bubble size is the count; red marks the mistakes."
        : `Red light marks the ${stats.mistakes.toLocaleString("en-US")} mistakes; dot size is the share of the row.`;
  const cellLabel = (r: number, c: number) =>
    `${matrix[r][c]} ${labels[r]} predicted ${labels[c]}, ${pct(rowShare(matrix, r, c))} of the row${r === c ? ", right" : ""}`;

  return (
    <div
      aria-label={ariaLabel}
      className={cn(styles.root, className)}
      data-seen={seen ? "true" : "false"}
      ref={ref}
      role="group"
    >
      {variant === "bubble" ? (
        <BubbleGrid cellLabel={cellLabel} labels={labels} matrix={matrix} max={stats.max} rowTotals={stats.rowTotals} />
      ) : (
        <table className={styles.table}>
          <caption className="sr-only">{ariaLabel}: rows are the actual class, columns the prediction</caption>
          <thead>
            <tr>
              <td className={styles.corner} />
              {labels.map((label) => (
                <th key={label} scope="col">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, r) => (
              <tr key={labels[r] ?? r}>
                <th scope="row">{labels[r]}</th>
                {row.map((value, c) => {
                  const share = rowShare(matrix, r, c);
                  if (variant === "ink") {
                    const k = inkLevel(share);
                    return (
                      <td
                        aria-label={cellLabel(r, c)}
                        className={styles.inkCell}
                        data-dark={inkIsDark(k) ? "" : undefined}
                        data-diag={r === c ? "" : undefined}
                        key={c}
                        style={{ "--k": k.toFixed(3) } as CSSProperties}
                      >
                        <span aria-hidden="true" className={styles.n}>{value}</span>
                        <span aria-hidden="true" className={styles.s}>{pct(share)}</span>
                      </td>
                    );
                  }
                  return (
                    <td aria-label={cellLabel(r, c)} className={styles.dotCell} key={c}>
                      <span aria-hidden="true" className={styles.dotIn}>
                        <i
                          className={styles.dot}
                          data-err={r === c ? undefined : ""}
                          style={{ "--d": `${(r * n + c) * 70}ms`, "--s": `${shareDot(share)}px` } as CSSProperties}
                        />
                        <span className={styles.n}>{value}</span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {variant === "bubble" ? null : <p className={styles.cap}>{caption ?? `${right} ${how}`}</p>}
    </div>
  );
}

function BubbleGrid({
  cellLabel,
  labels,
  matrix,
  max,
  rowTotals,
}: {
  cellLabel: (r: number, c: number) => string;
  labels: string[];
  matrix: number[][];
  max: number;
  rowTotals: number[];
}) {
  const [picked, setPicked] = useState<{ r: number; c: number } | null>(null);
  const n = labels.length;
  const worst = biggestMistake(matrix);
  const idle = worst
    ? `Most common mistake: ${worst.value} ${labels[worst.r]} ${worst.value === 1 ? "case was" : "cases were"} called ${labels[worst.c]}.`
    : "Every case was called right.";
  const say = (r: number, c: number) => {
    const v = matrix[r][c];
    return r === c
      ? `${v} of ${rowTotals[r]} ${labels[r]} cases were called ${labels[c]}: right.`
      : `${v} ${labels[r]} ${v === 1 ? "case was" : "cases were"} called ${labels[c]}, ${pct(rowShare(matrix, r, c))} of that row.`;
  };

  return (
    <div
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPicked(null);
      }}
      onMouseLeave={(event) => {
        if (!event.currentTarget.contains(document.activeElement)) setPicked(null);
      }}
    >
      <div className={styles.grid} role="group" aria-label="Rows are the actual class, columns the prediction" style={{ "--cols": n } as CSSProperties}>
        <span aria-hidden="true" />
        {labels.map((label) => (
          <span aria-hidden="true" className={styles.col} key={label}>{label}</span>
        ))}
        {matrix.map((row, r) => [
          <span aria-hidden="true" key={`h${r}`}>{labels[r]}</span>,
          ...row.map((v, c) => {
            const on = picked?.r === r && picked?.c === c;
            return (
              <button
                aria-label={cellLabel(r, c)}
                aria-pressed={on}
                className={styles.bubble}
                data-err={r === c ? undefined : ""}
                key={`${r}-${c}`}
                onClick={() => setPicked({ c, r })}
                onFocus={() => setPicked({ c, r })}
                onMouseEnter={() => setPicked({ c, r })}
                style={{ "--d": `${(r * n + c) * 80}ms`, "--s": `${shareDot(max > 0 ? v / max : 0, 6, 28)}px` } as CSSProperties}
                type="button"
              >
                <i aria-hidden="true" />
                <span aria-hidden="true">{v}</span>
              </button>
            );
          }),
        ])}
      </div>
      <p aria-live="polite" className={styles.read}>
        {picked ? say(picked.r, picked.c) : idle}
      </p>
    </div>
  );
}
