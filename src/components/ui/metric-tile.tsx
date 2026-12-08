"use client";

import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A key number (KPI), said plainly. Text stays neutral; the state's hue is one dot of light.
 * - "sentence" (default): a dot of light, the number big, then a short sentence a person would say
 *   ("99.9% uptime over the last 30 days"). Several sit in a `MetricList`: one frosted panel, thin rules.
 * - "tile": a frosted tile with a small label, the number, and a state word beside a dot of light.
 *   Several sit side by side in a `MetricList variant="tile"`.
 */
export type MetricTileVariant = "sentence" | "tile";

const ListContext = createContext<MetricTileVariant | null>(null);

export function MetricList({
  children,
  className,
  label,
  variant = "sentence",
}: {
  children: ReactNode;
  className?: string;
  /** Names the group for screen readers: "Service health". */
  label?: string;
  variant?: MetricTileVariant;
}) {
  return (
    <ListContext.Provider value={variant}>
      <ul
        aria-label={label}
        className={cn(
          "m-0 list-none p-0",
          variant === "tile"
            ? "grid grid-cols-[repeat(auto-fit,minmax(min(100%,120px),1fr))] gap-2"
            : "depth-surface frost rounded-[14px] border border-[var(--ds-gray-alpha-400)] px-4 py-3 [&>li+li]:border-t [&>li+li]:border-[var(--ds-gray-alpha-300)] [&>li:first-child]:pt-0 [&>li:last-child]:pb-0",
          className,
        )}
      >
        {children}
      </ul>
    </ListContext.Provider>
  );
}

export function MetricTile({
  className,
  color,
  label,
  sentence,
  value,
  variant,
  word,
}: {
  className?: string;
  /** The state's hue as light, e.g. var(--ds-green-700). */
  color: string;
  /** What the number is: "Uptime". The tile's label; the sentence's fallback. */
  label: string;
  /** "sentence": the words after the number, e.g. "uptime over the last 30 days". */
  sentence?: ReactNode;
  value: ReactNode;
  /** Inside a MetricList the list's variant is used. */
  variant?: MetricTileVariant;
  /** "tile": a state word beside the dot, e.g. "Good". */
  word?: string;
  /** Accepted for compatibility with the old tile; the new looks carry no icon box. */
  icon?: ReactNode;
}) {
  const inList = useContext(ListContext);
  const look = variant ?? inList ?? "sentence";
  const Root = inList ? "li" : "div";
  const dot = <span aria-hidden="true" className="light-dot" style={{ "--c": color } as CSSProperties} />;

  if (look === "tile") {
    return (
      <Root
        className={cn(
          "depth-surface frost lift min-w-0 rounded-[12px] border border-[var(--ds-gray-alpha-400)] px-3 pb-2.5 pt-2.5",
          className,
        )}
      >
        <span className="block text-[12px] text-[var(--ds-gray-900)]">{label}</span>
        <b className="block whitespace-nowrap text-[22px] font-semibold leading-[1.25] tracking-[-0.01em] text-[var(--ds-gray-1000)] [font-variant-numeric:tabular-nums]">
          {value}
        </b>
        {word ? (
          <span className="mt-0.5 inline-flex items-center gap-1.5 text-[12px] text-[var(--ds-gray-900)]">
            {dot}
            {word}
          </span>
        ) : null}
      </Root>
    );
  }

  return (
    <Root className={cn("flex items-baseline gap-2.5 py-2", !inList && "py-0", className)}>
      <span className="relative -top-[2px] inline-flex">{dot}</span>
      <p className="m-0 min-w-0 text-[13px] leading-[1.35] text-[var(--ds-gray-900)]">
        <b className="mr-1 text-[18px] font-semibold tracking-[-0.01em] text-[var(--ds-gray-1000)] [font-variant-numeric:tabular-nums]">
          {value}
        </b>
        {sentence ?? label.toLowerCase()}
      </p>
    </Root>
  );
}
