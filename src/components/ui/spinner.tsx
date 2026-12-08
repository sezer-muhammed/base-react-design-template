"use client";

import { useId, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * A calm "working on it" mark, in place of a spinning Loader2 icon.
 * - "dots" (default): three dots of light gather on a spring and part again; when `done`, they merge into one
 *   green dot.
 * - "drop": a liquid drop slowly stretches, lets a bead fall and rounds again; when `done`, it settles into a
 *   green drop with a check.
 * Under reduced motion both stand still (three dots close together, a round drop).
 *
 * With `label` it is a polite live region that screen readers announce; leave it out when the words beside it
 * already say what is happening.
 */
export function Spinner({
  className,
  done = false,
  label,
  size,
  variant = "dots",
}: {
  className?: string;
  /** The work finished: the dots merge, the drop settles with a check. */
  done?: boolean;
  /** Read out by screen readers ("Loading results", then "12 results"). */
  label?: string;
  /** Dots: the diameter of one dot in px (default 8). Drop: the drop's width in px (default 64). */
  size?: number;
  variant?: "dots" | "drop";
}) {
  const id = useId().replace(/[^\w-]/g, "");
  const style = size ? ({ "--lq-size": `${size}px` } as CSSProperties) : undefined;
  const a11y = label ? { role: "status" as const, "aria-live": "polite" as const } : { "aria-hidden": true as const };

  if (variant === "drop") {
    return (
      <span {...a11y} className={cn("inline-flex", className)}>
        <svg aria-hidden="true" className="lq-drop" data-done={done ? "" : undefined} style={style} viewBox="0 0 60 64">
          <defs>
            <filter height="200%" id={`${id}-goo`} width="200%" x="-50%" y="-50%">
              <feGaussianBlur in="SourceGraphic" result="b" stdDeviation="3.2" />
              <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" />
            </filter>
            <linearGradient id={`${id}-grad`} x1="0" x2="0.6" y1="0" y2="1">
              <stop className="lq-drop-s0" offset="0" />
              <stop className="lq-drop-s1" offset="1" />
            </linearGradient>
          </defs>
          <g fill={`url(#${id}-grad)`} filter={`url(#${id}-goo)`}>
            <circle className="lq-drop-top" cx="30" cy="22" r="10" />
            <circle className="lq-drop-fall" cx="30" cy="24" r="6.5" />
          </g>
          <circle className="lq-drop-done" cx="30" cy="22" r="10" />
          <path className="lq-drop-check" d="M25.2 22.4l3.4 3.4 6.2-6.6" />
        </svg>
        {label ? <span className="sr-only">{label}</span> : null}
      </span>
    );
  }

  return (
    <span {...a11y} className={cn("inline-flex items-center", className)}>
      <span aria-hidden="true" className="lq-gather" data-done={done ? "" : undefined} style={style}>
        <i className="lq-light" />
        <i className="lq-light" />
        <i className="lq-light" />
      </span>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
