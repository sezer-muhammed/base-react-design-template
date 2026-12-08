"use client";

import { CircleCheck, Info, OctagonAlert, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type AlertTone = "info" | "success" | "warning" | "danger";

const tones: Record<AlertTone, { color: string; icon: LucideIcon; role: "status" | "alert" }> = {
  danger: { color: "var(--ds-red-700)", icon: OctagonAlert, role: "alert" },
  info: { color: "var(--ds-blue-700)", icon: Info, role: "status" },
  success: { color: "var(--ds-green-700)", icon: CircleCheck, role: "status" },
  warning: { color: "var(--ds-amber-700)", icon: TriangleAlert, role: "alert" },
};

/**
 * A one-line banner: an icon, a bold word, a short sentence, an optional action and a close button. A thin line
 * of light along its lower edge carries the tone's colour; the text stays neutral.
 *
 * With `duration` (ms) the alert is timed: the line fills from left to right and the alert closes itself when
 * it is full. Pointing at it or moving focus into it holds the line, so nobody loses a message they are
 * reading; it also waits while it is off screen or the tab is hidden. Under reduced motion nothing closes by
 * itself and the line rests full. Without `duration` it stays
 * until closed (or always, when there is no `onDismiss`).
 */
export function Alert({
  action,
  children,
  className,
  color,
  duration,
  icon,
  onDismiss,
  title,
  tone = "info",
}: {
  /** A small text button, e.g. "Undo" or "Review". */
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Overrides the tone's colour (any CSS colour). */
  color?: string;
  /** Milliseconds before a timed alert closes itself. */
  duration?: number;
  icon?: LucideIcon;
  /** Called after the alert has faded out (closed by hand or by its timer). Shows the close button. */
  onDismiss?: () => void;
  title: ReactNode;
  tone?: AlertTone;
}) {
  const preset = tones[tone];
  const Icon = icon ?? preset.icon;
  const [gone, setGone] = useState(false);
  const [held, setHeld] = useState(false);
  const timer = useRef(0);
  const ref = useRef<HTMLDivElement>(null);

  const [away, setAway] = useState(true);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // A timed alert only counts down while someone can see it: on screen, in a visible tab.
  useEffect(() => {
    const node = ref.current;
    if (!node || !duration) return;
    let onScreen = false;
    const sync = () => setAway(!onScreen || document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [duration]);

  function dismiss() {
    if (gone) return;
    setGone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onDismiss?.(), 500);
  }

  const timed = Boolean(duration && onDismiss);
  const style = { "--alert-c": color ?? preset.color, "--alert-ms": `${duration ?? 0}ms` } as CSSProperties;

  return (
    <div
      className={cn("srt-alert frost", gone && "is-gone", className)}
      data-held={held || away || undefined}
      data-timed={timed || undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
      }}
      onFocus={() => setHeld(true)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(ref.current?.contains(document.activeElement) ?? false)}
      ref={ref}
      role={preset.role}
      style={style}
    >
      <Icon aria-hidden="true" className="srt-alert-icon" strokeWidth={1.6} />
      <p className="min-w-0 text-[13px] leading-5 text-[var(--ds-gray-900)]">
        <b className="font-semibold text-[var(--ds-gray-1000)]">{title}</b>
        {children ? <> {children}</> : null}
      </p>
      {action ? <span className="srt-alert-action">{action}</span> : <span />}
      {onDismiss ? (
        <button aria-label="Dismiss" className="srt-alert-x" onClick={dismiss} type="button">
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      ) : (
        <span />
      )}
      <span aria-hidden="true" className="srt-alert-line">
        <i onAnimationEnd={timed ? dismiss : undefined} />
      </span>
    </div>
  );
}

/** The text button that sits inside an alert or a toast ("Undo", "Review"). */
export function AlertAction({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button className="srt-text-action" onClick={onClick} type="button">
      {children}
    </button>
  );
}
