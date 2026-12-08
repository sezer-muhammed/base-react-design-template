"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

type TooltipSide = "top" | "bottom";

/** Space between the trigger and the tip: tight when the tip grows out of the dot, wider when a thread joins them. */
const GAP = { bloom: 6, thread: 26 } as const;
const EDGE = 8;
const CLOSE_MS = 650;

type Placement = { left: number; ox: number; oy: number; path: string; top: number };

/**
 * A dot, a label, and an explanation on hover or focus.
 *
 * - `bloom` (default): the label's dot of light grows into the tip, opening as a circle from the dot and fading
 *   from the dot's colour to the surface; on close it draws back into the dot.
 * - `thread`: the tip waits a little away from the label, and a thin thread of light drawn from the dot shows
 *   what it explains.
 *
 * The tip is portalled to <body> with fixed coordinates, so a table or card with overflow hidden or scroll
 * around the label cannot cut it off, and it flips to the other side when there is no room. Escape closes it.
 * Under reduced motion it simply appears.
 */
export function InfoTooltip({
  className,
  color,
  description,
  label,
  side = "top",
  variant = "bloom",
}: {
  className?: string;
  color: string;
  description: string;
  label: string;
  side?: TooltipSide;
  variant?: "bloom" | "thread";
}) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const closeTimer = useRef(0);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const dot = dotRef.current;
    const tip = tipRef.current;
    if (!trigger || !dot || !tip) return;
    const anchor = trigger.getBoundingClientRect();
    const d = dot.getBoundingClientRect();
    const box = { height: tip.offsetHeight, width: tip.offsetWidth };
    const gap = GAP[variant];
    const roomAbove = anchor.top - gap - box.height >= EDGE;
    const roomBelow = anchor.bottom + gap + box.height <= window.innerHeight - EDGE;
    const above = side === "top" ? roomAbove || !roomBelow : !(roomBelow || !roomAbove);
    const top = above ? anchor.top - gap - box.height : anchor.bottom + gap;
    const wanted = variant === "thread" ? d.left + 22 : d.left - 10;
    const left = Math.min(Math.max(EDGE, wanted), window.innerWidth - box.width - EDGE);
    const cx = d.left + d.width / 2;
    const cy = d.top + d.height / 2;
    // The thread runs from the dot to the tip's near corner, leaving and arriving vertically.
    const x2 = left + 18;
    const y2 = above ? top + box.height : top;
    const y1 = above ? d.top - 2 : d.bottom + 2;
    const bend = (y2 - y1) * 0.7;
    const path = `M${cx.toFixed(1)},${y1.toFixed(1)} C${cx.toFixed(1)},${(y1 + bend).toFixed(1)} ${x2.toFixed(1)},${(y2 - bend).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
    setPlacement({ left, ox: cx - left, oy: cy - top, path, top });
  }, [side, variant]);

  // Measure as soon as the tip is in the DOM (before paint), then let the open state in on the next frame so
  // the growth starts from the dot at its final place.
  useLayoutEffect(() => {
    if (!mounted) return;
    place();
  }, [mounted, place]);

  useEffect(() => {
    if (!open || !placement) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setShown(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [open, placement]);

  useEffect(() => {
    if (!mounted) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("keydown", close);
    };
  }, [mounted, place]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  function show() {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
    setMounted(true);
  }

  function hide() {
    setOpen(false);
    setShown(false);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setMounted(false);
      setPlacement(null);
    }, CLOSE_MS);
  }

  const style = {
    "--c": color,
    "--ox": `${placement?.ox ?? 12}px`,
    "--oy": `${placement?.oy ?? 12}px`,
    left: placement?.left ?? 0,
    top: placement?.top ?? 0,
  } as CSSProperties;

  return (
    <span className={cn("relative inline-flex min-w-0", className)}>
      <button
        aria-describedby={tooltipId}
        className="inline-flex min-w-0 items-center gap-2 rounded-[6px] py-1 text-left font-semibold outline-none hover:text-[var(--ds-gray-1000)] focus-visible:shadow-[var(--ds-focus-ring)]"
        onBlur={hide}
        onFocus={show}
        onPointerEnter={show}
        onPointerLeave={hide}
        ref={triggerRef}
        type="button"
      >
        <span
          aria-hidden="true"
          className="srt-tip-anchor h-[0.7em] w-[0.7em] shrink-0 rounded-full"
          ref={dotRef}
          style={{ "--c": color } as CSSProperties}
        />
        <span className="truncate">{label}</span>
      </button>
      {/* aria-describedby always resolves: to the visible tip while it is mounted, otherwise to hidden text. */}
      {mounted && typeof document !== "undefined" ? (
        createPortal(
          <>
            {variant === "thread" && placement ? (
              <svg aria-hidden="true" className="srt-tip-thread" data-open={shown || undefined} style={{ "--c": color } as CSSProperties}>
                <path d={placement.path} pathLength={1} />
                <circle cx={placement.ox + placement.left} cy={placement.oy + placement.top} r={2.2} />
              </svg>
            ) : null}
            <span
              className={cn("srt-tip", variant === "thread" ? "srt-tip-thread-box" : "srt-tip-bloom")}
              data-open={shown || undefined}
              data-placed={placement ? "" : undefined}
              id={tooltipId}
              ref={tipRef}
              role="tooltip"
              style={style}
            >
              <span className="srt-tip-body">
                <span className="mb-1 flex items-center gap-2 font-semibold text-[var(--ds-gray-1000)]">
                  {variant === "thread" ? <span aria-hidden="true" className="srt-tip-anchor h-[0.7em] w-[0.7em] rounded-full" /> : null}
                  {label}
                </span>
                {description}
              </span>
            </span>
          </>,
          document.body,
        )
      ) : (
        <span className="sr-only" id={tooltipId} role="tooltip">
          {description}
        </span>
      )}
    </span>
  );
}
