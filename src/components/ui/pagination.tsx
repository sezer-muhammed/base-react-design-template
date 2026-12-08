"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { useSnapDrag } from "@/lib/use-snap-drag";

/** Width of one page number in the `numbers` strip. */
const SLOT = 34;
/** Pages kept in the DOM either side of the current one in the `numbers` strip. */
const WINDOW = 24;

type PaginationProps = {
  className?: string;
  currentPage: number;
  limit: number;
  /** Transport-agnostic: wire to a router push, state setter, or fetch. Fires once a drag or flick has landed. */
  onPageChange: (page: number) => void;
  total: number;
  /**
   * `slider` (default): "Page 3 of 21" over a rail whose filled part glows; drag or flick the thumb (it carries
   * on, then snaps to a page), tap the rail, or use the arrow keys, Page Up/Down, Home and End.
   * `numbers`: unboxed page numbers on a strip that slides under a fixed frosted pill, like a camera's mode
   * picker: swipe or flick it and it snaps to a number; click a number; or arrow through them (a listbox).
   */
  variant?: "slider" | "numbers";
};

function pageKeys(event: KeyboardEvent, page: number, totalPages: number) {
  const big = Math.max(1, Math.round(totalPages / 10));
  const keys: Record<string, number> = {
    ArrowDown: page - 1,
    ArrowLeft: page - 1,
    ArrowRight: page + 1,
    ArrowUp: page + 1,
    End: totalPages,
    Home: 1,
    PageDown: page - big,
    PageUp: page + big,
  };
  const next = keys[event.key];
  if (next === undefined) return null;
  event.preventDefault();
  return Math.min(totalPages, Math.max(1, next));
}

export function Pagination({ className, currentPage, limit, onPageChange, total, variant = "slider" }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages <= 1) return null;
  const page = Math.min(totalPages, Math.max(1, currentPage));
  const props = { className, limit, onPageChange, page, total, totalPages };
  return variant === "numbers" ? <NumbersPager {...props} /> : <SliderPager {...props} />;
}

type PagerProps = {
  className?: string;
  limit: number;
  onPageChange: (page: number) => void;
  page: number;
  total: number;
  totalPages: number;
};

function range(page: number, limit: number, total: number) {
  return [Math.min((page - 1) * limit + 1, total), Math.min(page * limit, total)] as const;
}

function Arrow({ dir, disabled, onClick }: { dir: -1 | 1; disabled: boolean; onClick: () => void }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button aria-label={dir < 0 ? "Previous page" : "Next page"} className="srt-pager-arrow" disabled={disabled} onClick={onClick} type="button">
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  );
}

/** The page under the pointer while it moves, kept in sync with the committed page otherwise. */
function usePreview(page: number) {
  const [preview, setPreview] = useState(page);
  const [seen, setSeen] = useState(page);
  if (seen !== page) {
    setSeen(page);
    setPreview(page);
  }
  return [preview, setPreview] as const;
}

function SliderPager({ className, limit, onPageChange, page, total, totalPages }: PagerProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const [preview, setPreview] = usePreview(page);
  const max = totalPages - 1;
  const [from, to] = range(preview, limit, total);

  const apply = useCallback((position: number) => {
    railRef.current?.style.setProperty("--p", String(position / max));
  }, [max]);
  const pixelsPerStep = useCallback(() => {
    const rail = railRef.current;
    return rail ? (rail.clientWidth - 20) / max : 1;
  }, [max]);

  const drag = useSnapDrag({
    apply,
    count: totalPages,
    index: page - 1,
    onCommit: (index) => index + 1 !== page && onPageChange(index + 1),
    onPreview: (index) => setPreview(index + 1),
    onTap: (clientX) => {
      const rail = railRef.current;
      if (!rail) return;
      const box = rail.getBoundingClientRect();
      const step = Math.round(((clientX - box.left - 10) / (box.width - 20)) * max);
      drag.settleTo(Math.min(max, Math.max(0, step)));
      thumbRef.current?.focus({ preventScroll: true });
    },
    pixelsPerStep,
  });

  return (
    <div className={cn("srt-pager srt-pager-slider", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <p aria-hidden="true" className="text-[15px] text-[var(--ds-gray-900)]">
          Page <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{preview}</b> of <span className="tabular-nums">{totalPages}</span>
        </p>
        <p className="text-[12px] tabular-nums text-[var(--ds-gray-900)]">
          {from}–{to} of {total}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Arrow dir={-1} disabled={page === 1} onClick={() => onPageChange(page - 1)} />
        <div className="srt-pager-rail" ref={railRef} {...drag.handlers}>
          <span aria-hidden="true" className="srt-pager-glow" />
          <span aria-hidden="true" className="srt-pager-track">
            <span className="srt-pager-fill" />
          </span>
          {totalPages <= 40 ? (
            <span aria-hidden="true" className="srt-pager-ticks">
              {Array.from({ length: totalPages }, (_, i) => (
                <i data-on={i < preview || undefined} key={i} style={{ left: `calc(10px + ${i / max} * (100% - 20px))` }} />
              ))}
            </span>
          ) : null}
          <span
            aria-label="Page"
            aria-valuemax={totalPages}
            aria-valuemin={1}
            aria-valuenow={preview}
            aria-valuetext={`Page ${preview} of ${totalPages}`}
            className="srt-pager-thumb"
            onKeyDown={(event) => {
              const next = pageKeys(event, page, totalPages);
              if (next !== null && next !== page) onPageChange(next);
            }}
            ref={thumbRef}
            role="slider"
            tabIndex={0}
          />
        </div>
        <Arrow dir={1} disabled={page === totalPages} onClick={() => onPageChange(page + 1)} />
      </div>
      <div aria-hidden="true" className="srt-pager-ends">
        <span>1</span>
        <span>{totalPages}</span>
      </div>
    </div>
  );
}

function NumbersPager({ className, limit, onPageChange, page, total, totalPages }: PagerProps) {
  const listId = useId();
  const viewRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = usePreview(page);
  const [from, to] = range(page, limit, total);

  const apply = useCallback((position: number) => {
    const view = viewRef.current;
    const strip = stripRef.current;
    if (!view || !strip) return;
    strip.style.transform = `translateX(${(view.clientWidth / 2 - SLOT / 2 - position * SLOT).toFixed(2)}px)`;
  }, []);

  const drag = useSnapDrag({
    apply,
    count: totalPages,
    direction: -1,
    index: page - 1,
    onCommit: (index) => index + 1 !== page && onPageChange(index + 1),
    onPreview: (index) => setPreview(index + 1),
    pixelsPerStep: () => SLOT,
  });

  // Recentre when the strip's width changes (fonts, a narrower screen).
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const observer = new ResizeObserver(() => apply(page - 1));
    observer.observe(view);
    return () => observer.disconnect();
  }, [apply, page]);

  const first = Math.max(1, preview - WINDOW);
  const last = Math.min(totalPages, preview + WINDOW);
  const optionId = (n: number) => `${listId}-p${n}`;

  return (
    <div className={cn("srt-pager srt-pager-numbers", className)}>
      <p className="text-center text-[12px] text-[var(--ds-gray-900)]">
        Showing <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{from}</b> to{" "}
        <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{to}</b> of{" "}
        <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{total}</b> results
      </p>
      <div className="flex items-center justify-center gap-1.5">
        <Arrow dir={-1} disabled={page === 1} onClick={() => onPageChange(page - 1)} />
        <div
          aria-activedescendant={optionId(preview)}
          aria-label="Page"
          aria-orientation="horizontal"
          className="srt-pager-view"
          onKeyDown={(event) => {
            const next = pageKeys(event, page, totalPages);
            if (next !== null && next !== page) onPageChange(next);
          }}
          ref={viewRef}
          role="listbox"
          tabIndex={0}
          {...drag.handlers}
        >
          <span aria-hidden="true" className="srt-pager-pill" />
          <div className="srt-pager-strip" ref={stripRef}>
            {Array.from({ length: last - first + 1 }, (_, i) => first + i).map((n) => (
              <div
                aria-label={`Page ${n}`}
                aria-selected={n === preview}
                className="srt-pager-num"
                data-dist={Math.min(3, Math.abs(n - preview))}
                id={optionId(n)}
                key={n}
                onClick={() => {
                  if (drag.lastWasDrag()) return;
                  drag.settleTo(n - 1);
                }}
                role="option"
                style={{ left: (n - 1) * SLOT } as CSSProperties}
              >
                {n}
              </div>
            ))}
          </div>
        </div>
        <Arrow dir={1} disabled={page === totalPages} onClick={() => onPageChange(page + 1)} />
      </div>
    </div>
  );
}
