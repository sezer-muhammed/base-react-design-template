"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

type TooltipSide = "top" | "bottom";

const GAP = 8;

/**
 * A dot, a label, and an explanation on hover or focus. The explanation is portalled to <body> and placed
 * with fixed coordinates, so a table or card with overflow hidden or scroll around the label can no longer
 * cut it off (it used to be clipped inside RecordTable). It flips to the other side when there is no room.
 */
export function InfoTooltip({
  className,
  color,
  description,
  label,
  side = "top",
}: {
  className?: string;
  color: string;
  description: string;
  label: string;
  side?: TooltipSide;
}) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const tip = tipRef.current;
    if (!trigger || !tip) return;
    const anchor = trigger.getBoundingClientRect();
    const box = tip.getBoundingClientRect();
    const roomAbove = anchor.top - GAP - box.height >= 0;
    const roomBelow = anchor.bottom + GAP + box.height <= window.innerHeight;
    const placeTop = side === "top" ? roomAbove || !roomBelow : !(roomBelow || !roomAbove);
    const top = placeTop ? anchor.top - GAP - box.height : anchor.bottom + GAP;
    const left = Math.min(Math.max(8, anchor.left), window.innerWidth - box.width - 8);
    setPosition({ left, top });
  }, [side]);

  useEffect(() => {
    if (!open) return;
    place();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("keydown", close);
    };
  }, [open, place]);

  const show = () => setOpen(true);
  const hide = () => {
    setOpen(false);
    setPosition(null);
  };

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
          className="ds-dot h-[1em] w-[1em] shrink-0 rounded-full"
          style={{ background: color }}
        />
        <span className="truncate">{label}</span>
      </button>
      {/* Always in the DOM (hidden) so aria-describedby resolves; shown in a portal while open. */}
      {open && typeof document !== "undefined" ? (
        createPortal(
          <span
            className={cn(
              "pointer-events-none fixed z-[60] w-64 rounded-[7px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)] p-3 text-[12px] leading-5 text-[var(--ds-gray-900)] shadow-[var(--ds-shadow-lg)] transition-opacity duration-150",
              position ? "opacity-100" : "opacity-0",
            )}
            id={tooltipId}
            ref={tipRef}
            role="tooltip"
            style={{ left: position?.left ?? 0, top: position?.top ?? 0 }}
          >
            <span className="mb-1 flex items-center gap-2 font-semibold text-[var(--ds-gray-1000)]">
              <span
                aria-hidden="true"
                className="ds-dot h-[1em] w-[1em] rounded-full"
                style={{ background: color }}
              />
              {label}
            </span>
            {description}
          </span>,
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
