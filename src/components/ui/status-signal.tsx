import type { CSSProperties, ReactNode } from "react";
import { LiveWave } from "@/components/ui/live-indicator";
import { StatusDrop } from "@/components/ui/status-drop";
import { cn } from "@/lib/cn";

/**
 * Status as light. Text stays neutral; the state's hue (`color`, e.g. var(--ds-green-700)) shows only as a dot
 * of light, a light on a row's edge, or a soft glow around a capsule. Never the only cue: a word sits beside it.
 */

type StatusSignalVariant = "dot" | "inline" | "pill" | "cell" | "glass";

/**
 * How a lone status mark looks.
 * - "edge" (default): a thin light on the left edge of its row that leaks a little into it. Put it first in a
 *   row that has `relative` and about 12 px of left padding; it fills the row's height.
 * - "light": a dot of light with no ring, inline with the text.
 * - "ferro": a ferrofluid drop of the state's light; when the colour changes, a new drop falls into place,
 *   squashes once and settles (status-drop.tsx).
 * Other looks are added here as variants of the same mark.
 */
export type StatusDotVariant = "edge" | "light" | "ferro";

export function StatusDot({
  className,
  color,
  dashed = false,
  label,
  pulse = false,
  variant = "edge",
}: {
  className?: string;
  color: string;
  /** Edge only: a dashed hairline with no light, for something not started yet (a draft). */
  dashed?: boolean;
  /** Read out by screen readers. Leave out when a word next to it already says the state. */
  label?: string;
  /** Light only: one slow ring of light leaves the dot every few seconds (something live). */
  pulse?: boolean;
  variant?: StatusDotVariant;
}) {
  const style = { "--c": color } as CSSProperties;
  const a11y = label ? { "aria-label": label, role: "img" as const } : { "aria-hidden": true as const };

  if (variant === "ferro") return <StatusDrop className={className} color={color} label={label} />;

  if (variant === "edge") {
    return <span {...a11y} className={cn("status-edge", className)} data-dashed={dashed ? "" : undefined} style={style} />;
  }

  const dot = <span {...(pulse ? { "aria-hidden": true as const } : a11y)} className={cn("light-dot", !pulse && className)} style={style} />;
  return pulse ? (
    <LiveWave className={className} color={color} {...(label ? { label } : {})}>
      {dot}
    </LiveWave>
  ) : dot;
}

export function StatusSignal({
  children,
  className,
  color,
  pulse = false,
  variant = "inline",
}: {
  children?: ReactNode;
  className?: string;
  color: string;
  /** Something live: one slow ring of light leaves the dot every few seconds. */
  pulse?: boolean;
  /**
   * - "inline" / "cell": a light dot and the word, no box.
   * - "pill": a light capsule that follows the theme, with a soft halo of the state hue.
   * - "glass": the same capsule, for a picture or a busy background.
   * - "dot": the light dot alone, centred on the line.
   */
  variant?: StatusSignalVariant;
}) {
  const dot = <StatusDot color={color} pulse={pulse} variant="light" />;

  if (variant === "dot") {
    // `h-[1lh]` matches the surrounding line box, so the dot centres against the text beside it.
    return <span className={cn("inline-flex h-[1lh] shrink-0 items-center align-text-bottom", className)}>{dot}</span>;
  }

  if (variant === "pill" || variant === "glass") {
    return (
      <span className={cn("light-capsule", className)} style={{ "--c": color } as CSSProperties}>
        {dot}
        {children}
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2 text-[13px] font-medium text-[var(--ds-gray-1000)]", className)}>
      {dot}
      {children}
    </span>
  );
}
