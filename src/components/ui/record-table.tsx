"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { StatusDot } from "@/components/ui/status-signal";
import { cn } from "@/lib/cn";

export type RecordTableColumn<T> = {
  align?: "left" | "right";
  className?: string;
  header: string;
  key: string;
  render: (row: T) => ReactNode;
};

type RecordTableDensity = "default" | "roomy";

/** A row's state as light on its left edge: a hue, or a dashed hairline for something not started (a draft). */
export type RecordTableRowSignal = { color: string; dashed?: boolean; label?: string };

export function RecordTable<T>({
  columns,
  density = "default",
  fit = false,
  getRowId,
  minWidth = 640,
  onRowClick,
  rowClassName,
  rowSignal,
  rows,
}: {
  columns: readonly RecordTableColumn<T>[];
  /** "roomy" scales font, row height, and padding up for reading-heavy tables. */
  density?: RecordTableDensity;
  fit?: boolean;
  getRowId: (row: T) => string;
  minWidth?: number;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string | undefined;
  /**
   * The row's state as a thin light on the left edge of its first cell (the table-cell status look). Put the
   * state's word in a plain column; there is no pill. Return undefined for a row with no state.
   */
  rowSignal?: (row: T) => RecordTableRowSignal | undefined;
  rows: readonly T[];
}) {
  const roomy = density === "roomy";

  function handleKeyDown(event: KeyboardEvent<HTMLTableRowElement>, row: T) {
    if (!onRowClick) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onRowClick(row);
    }
  }

  return (
    <div className={cn(fit ? "overflow-hidden" : "overflow-x-auto")}>
      <table
        className={cn(
          "w-full border-collapse text-left",
          roomy ? "text-[14.25px]" : "text-[13px]",
          fit && "table-fixed",
        )}
        style={fit ? undefined : { minWidth }}
      >
        <thead>
          <tr className="border-b border-[var(--ds-gray-alpha-400)] bg-[var(--ds-gray-100)]">
            {columns.map((column) => (
              <th
                className={cn(
                  roomy ? "h-10 px-3.5 text-[13px]" : "h-9 px-3 text-[12px]",
                  "align-middle font-medium text-[var(--ds-gray-700)]",
                  column.align === "right" && "text-right",
                  column.className,
                )}
                key={column.key}
                scope="col"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const interactive = Boolean(onRowClick);

            return (
              <tr
                className={cn(
                  "border-b border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] transition last:border-b-0 hover:bg-[var(--ds-gray-100)]",
                  interactive && "cursor-pointer outline-none focus-visible:shadow-[var(--ds-focus-ring)]",
                  rowClassName?.(row),
                )}
                key={getRowId(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={(event) => handleKeyDown(event, row)}
                role={interactive ? "button" : undefined}
                tabIndex={interactive ? 0 : undefined}
              >
                {columns.map((column, index) => {
                  const signal = index === 0 ? rowSignal?.(row) : undefined;
                  return (
                    <td
                      className={cn(
                        roomy ? "h-12 px-3.5" : "h-11 px-3",
                        "align-middle text-[var(--ds-gray-1000)]",
                        column.align === "right" && "text-right tabular-nums",
                        signal && "relative",
                        column.className,
                      )}
                      key={column.key}
                    >
                      {signal ? <StatusDot color={signal.color} dashed={signal.dashed} label={signal.label} /> : null}
                      {column.render(row)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
