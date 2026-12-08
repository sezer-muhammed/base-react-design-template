"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useOnScreen, useReducedMotion } from "@/components/ui/charts/chart-kit";
import { cn } from "@/lib/cn";

/**
 * "This is live", said calmly. Three looks, one job:
 * - "wave" (default): a dot of light, and every few seconds one ring of light leaves it.
 * - "heartbeat": a small line of the latest values that flows to the left as new ones arrive.
 * - "ago": no motion, just time: "Live · updated 2 s ago", and the dot brightens once when data lands.
 * Text stays neutral; the hue (`color`) is only light. Loops stop off screen, in a hidden tab and under
 * reduced motion.
 */
export type LiveIndicatorVariant = "wave" | "heartbeat" | "ago";

type LiveIndicatorProps = {
  className?: string;
  /** The light's hue, e.g. var(--ds-green-700). */
  color?: string;
  /** The word beside the light. */
  label?: string;
  /** False shows the paused state: a still, hollow dot and `pausedLabel`. */
  live?: boolean;
  pausedLabel?: string;
  variant?: LiveIndicatorVariant;
  /** "ago": when the data last changed (ms since epoch, or a Date). */
  updatedAt?: number | Date;
  /** "ago": a count shown under the line, e.g. "1,284 events today". */
  detail?: ReactNode;
  /** "heartbeat": the latest values, oldest first; append one to make the line flow. */
  values?: readonly number[];
  /** "heartbeat": the unit after the latest value, e.g. "req/s". */
  unit?: string;
  /** "heartbeat": what the line covers, e.g. "Last 30 seconds". */
  caption?: string;
};

export function LiveIndicator({ variant = "wave", ...props }: LiveIndicatorProps) {
  if (variant === "heartbeat") return <HeartbeatLine {...props} />;
  if (variant === "ago") return <UpdatedAgo {...props} />;
  return <WaveLabel {...props} />;
}

/** A dot whose ring of light runs only while it is on screen and the tab is visible. */
export function LiveWave({ children, className, color, label }: { children: ReactNode; className?: string; color: string; label?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const onScreen = useOnScreen(ref);
  return (
    <span
      {...(label ? { "aria-label": label, role: "img" as const } : { "aria-hidden": true as const })}
      className={cn("live-wave", className)}
      data-paused={onScreen ? undefined : ""}
      ref={ref}
      style={{ "--c": color } as CSSProperties}
    >
      {children}
    </span>
  );
}

function Dot({ color, hollow }: { color: string; hollow?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="light-dot"
      style={{
        "--c": color,
        ...(hollow ? { background: "transparent", boxShadow: `inset 0 0 0 1.5px ${color}` } : null),
      } as CSSProperties}
    />
  );
}

function WaveLabel({ className, color = "var(--ds-green-700)", label = "Live", live = true, pausedLabel = "Paused" }: LiveIndicatorProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[12px] font-medium text-[var(--ds-gray-1000)]", className)}>
      {live ? (
        <LiveWave color={color}>
          <Dot color={color} />
        </LiveWave>
      ) : (
        <Dot color="var(--ds-gray-700)" hollow />
      )}
      {live ? label : pausedLabel}
    </span>
  );
}

/** Seconds since `since`, re-read every second while on screen. */
function useSecondsSince(since: number | undefined, ref: React.RefObject<Element | null>) {
  const onScreen = useOnScreen(ref);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (since === undefined || !onScreen) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [since, onScreen]);
  if (since === undefined || now === null) return null;
  return Math.max(0, Math.floor((now - since) / 1000));
}

export function formatAgo(seconds: number | null) {
  if (seconds === null) return "updated just now";
  if (seconds < 1) return "updated just now";
  if (seconds < 60) return `updated ${seconds} s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `updated ${minutes} min ago`;
  return `updated ${Math.floor(minutes / 60)} h ago`;
}

function UpdatedAgo({ className, color = "var(--ds-green-700)", detail, label = "Live", live = true, pausedLabel = "Paused", updatedAt }: LiveIndicatorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const since = updatedAt === undefined ? undefined : +updatedAt;
  const seconds = useSecondsSince(since, ref);
  const reduced = useReducedMotion();
  return (
    <div className={cn("grid gap-1", className)} ref={ref}>
      <p className="m-0 flex items-center gap-2 text-[13px] text-[var(--ds-gray-1000)] [font-variant-numeric:tabular-nums]">
        {/* A new key restarts the one-off brightening whenever the data changes. */}
        <span className={cn("inline-flex", !reduced && live && "live-flash")} key={since} style={{ "--c": color } as CSSProperties}>
          <Dot color={live ? color : "var(--ds-gray-700)"} hollow={!live} />
        </span>
        <span>
          {live ? label : pausedLabel} · {formatAgo(seconds)}
        </span>
      </p>
      {detail ? <p className="m-0 text-[12.5px] text-[var(--ds-gray-900)] [font-variant-numeric:tabular-nums]">{detail}</p> : null}
    </div>
  );
}

const W = 220;
const H = 60;

/** A smooth path through points (x, y), as cubic curves with horizontal tangents. */
export function smoothPath(points: readonly (readonly [number, number])[]) {
  if (!points.length) return "";
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let k = 1; k < points.length; k++) {
    const [x0, y0] = points[k - 1];
    const [x1, y1] = points[k];
    const mx = (x0 + x1) / 2;
    d += ` C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

function HeartbeatLine({ caption, className, color = "var(--ds-green-700)", label = "Live", live = true, pausedLabel = "Paused", unit, values = [] }: LiveIndicatorProps) {
  const reduced = useReducedMotion();
  const [shift, setShift] = useState({ count: values.length, dx: 0, animate: false });
  const n = values.length;
  // The oldest value sits one step left of the frame, so the line slides in with no gap at the left edge.
  const dx = n > 2 ? W / (n - 2) : W;

  // When a value arrives, draw the line one step to the right, then let it slide into place.
  if (shift.count !== n || (shift.dx !== 0 && !shift.animate && reduced)) {
    setShift({ count: n, dx: reduced || !live ? 0 : dx, animate: false });
  }
  useEffect(() => {
    if (shift.dx === 0 || shift.animate) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShift((s) => ({ ...s, dx: 0, animate: true }))));
    return () => cancelAnimationFrame(id);
  }, [shift]);

  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const yOf = (v: number) => H - 6 - ((v - lo) / span) * (H - 14);
  const points = values.map((v, k) => [(k - 1) * dx, yOf(v)] as const);
  const line = smoothPath(points);
  const latest = values[n - 1];
  const headY = n ? yOf(latest) : H / 2;
  const transition = shift.animate ? "transform 1.2s cubic-bezier(0.25, 0.1, 0.25, 1)" : "none";

  return (
    <figure className={cn("m-0 grid gap-1.5", className)} style={{ "--c": live ? color : "var(--ds-gray-700)" } as CSSProperties}>
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--ds-gray-1000)]">
          <Dot color={live ? color : "var(--ds-gray-700)"} hollow={!live} />
          {live ? label : pausedLabel}
        </span>
        {n ? (
          <span className="text-[12.5px] text-[var(--ds-gray-900)] [font-variant-numeric:tabular-nums]">
            <span className="font-medium text-[var(--ds-gray-1000)]">{Math.round(latest)}</span>
            {unit ? ` ${unit}` : null}
          </span>
        ) : null}
      </div>
      <div className="relative pr-2">
        <svg aria-hidden="true" className="block h-[60px] w-full overflow-hidden" preserveAspectRatio="none" viewBox={`0 0 ${W} ${H}`}>
          <g style={{ transform: `translateX(${shift.dx}px)`, transition }}>
            <path d={`${line} L${W} ${H} L${-dx} ${H} Z`} fill="color-mix(in srgb, var(--c) 18%, transparent)" />
            <path
              d={line}
              fill="none"
              stroke="var(--c)"
              strokeLinecap="round"
              strokeWidth={1.8}
              style={{ filter: "drop-shadow(0 0 3px color-mix(in srgb, var(--c) 55%, transparent))" }}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
        {/* The head is "now": a dot of light at the latest value. */}
        <span
          aria-hidden="true"
          className="light-dot absolute right-2 -mr-[3.5px] -mt-[3.5px]"
          style={{ top: `${(headY / H) * 100}%`, transition: reduced ? "none" : "top 1.2s cubic-bezier(0.25, 0.1, 0.25, 1)" }}
        />
      </div>
      {caption ? <figcaption className="text-[12px] text-[var(--ds-gray-900)]">{caption}</figcaption> : null}
    </figure>
  );
}
