"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { aimSpan, createSpan, springSettled, stepSpan, stepSpring, type LiquidSpan, type Spring } from "@/lib/spring";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type ToggleVariant = "liquid" | "word" | "row";

const TRACK = 46, KNOB = 20, PAD = 2, TRAVEL = TRACK - 2 - KNOB - PAD * 2; // inner width = track minus its 1 px border

/** The liquid knob: a spring carries it across, it stretches with its speed and gathers back when it lands. */
function useLiquidKnob(checked: boolean) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const state = useRef<{ s: Spring; raf: number; first: boolean }>({ s: { x: checked ? TRAVEL : 0, v: 0 }, raf: 0, first: true });

  const paint = useCallback((x: number, v: number) => {
    const knob = knobRef.current, button = buttonRef.current;
    if (!knob || !button) return;
    const stretch = Math.min(10, Math.abs(v) * 0.04);
    let left = PAD + x - (v > 0 ? stretch : 0), w = KNOB + stretch;
    if (left < PAD) { w -= PAD - left; left = PAD; }
    if (left + w > TRACK - 2 - PAD) w = TRACK - 2 - PAD - left;
    const h = KNOB - stretch * 0.32;
    knob.style.transform = `translate(${(left - PAD).toFixed(2)}px, ${((KNOB - h) / 2).toFixed(2)}px)`;
    knob.style.width = `${w.toFixed(2)}px`;
    knob.style.height = `${h.toFixed(2)}px`;
    button.style.setProperty("--p", Math.max(0, Math.min(1, x / TRAVEL)).toFixed(3));
  }, []);

  useLayoutEffect(() => {
    const st = state.current, target = checked ? TRAVEL : 0;
    cancelAnimationFrame(st.raf);
    if (st.first || reducedMotion()) {
      st.first = false;
      st.s = { x: target, v: 0 };
      paint(target, 0);
      return;
    }
    let last = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      stepSpring(st.s, target, dt, 180, 0.62);
      if (springSettled(st.s, target, 0.05)) { st.s = { x: target, v: 0 }; paint(target, 0); st.raf = 0; return; }
      paint(st.s.x, st.s.v);
      st.raf = requestAnimationFrame(frame);
    };
    st.raf = requestAnimationFrame(frame);
  }, [checked, paint]);

  useEffect(() => () => cancelAnimationFrame(state.current.raf), []);
  return { buttonRef, knobRef };
}

/**
 * A switch for one setting.
 * - "liquid" (default): the knob flows across like a drop, stretching with its speed, and a soft green light
 *   fills the track behind it.
 * - "word": the state is written inside the track (On / Off), for people who cannot rely on colour or position.
 * - "row": the whole row is the switch (title, hint, a dot and a thin bar that light up from within); pass
 *   `hint` and use it on its own line, not inside PreferenceRow.
 */
export function Toggle({
  checked,
  className,
  disabled,
  hint,
  label,
  onChange,
  variant = "liquid",
}: {
  checked: boolean;
  className?: string;
  disabled?: boolean;
  /** Row variant: the line under the title. */
  hint?: string;
  /** The setting's name. The row variant shows it; the others read it out. */
  label: string;
  onChange: (next: boolean) => void;
  variant?: ToggleVariant;
}) {
  const { buttonRef, knobRef } = useLiquidKnob(checked);
  const common = {
    "aria-checked": checked,
    disabled,
    onClick: () => onChange(!checked),
    role: "switch" as const,
    type: "button" as const,
  };
  const focus = "outline-none focus-visible:shadow-[var(--ds-focus-ring)]";

  if (variant === "row") {
    return (
      <button {...common} className={cn("lq-row", focus, className)}>
        <span aria-hidden="true" className="lq-light lq-row-dot" />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium leading-5 text-[var(--ds-gray-1000)]">{label}</span>
          {hint ? <span className="block text-[12px] leading-4 text-[var(--ds-gray-900)]">{hint}</span> : null}
        </span>
        <span aria-hidden="true" className="lq-row-end">
          <span className="lq-row-word">{checked ? "On" : "Off"}</span>
          <span className="lq-row-bar"><i /></span>
        </span>
      </button>
    );
  }

  if (variant === "word") {
    return (
      <button {...common} aria-label={label} className={cn("lq-word", focus, className)}>
        <span aria-hidden="true" className="lq-word-text lq-word-on">On</span>
        <span aria-hidden="true" className="lq-word-text lq-word-off">Off</span>
        <span aria-hidden="true" className="lq-word-knob" />
      </button>
    );
  }

  return (
    <button {...common} aria-label={label} className={cn("lq-switch", focus, className)} ref={buttonRef}>
      <span aria-hidden="true" className="lq-switch-light" />
      <span aria-hidden="true" className="lq-switch-knob" ref={knobRef} />
    </button>
  );
}

/** A settings row: title + hint on the left, a control slot on the right. */
export function PreferenceRow({
  control,
  hint,
  title,
}: {
  control: ReactNode;
  hint: string;
  title: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[var(--ds-gray-alpha-300)] py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[14px] font-medium leading-5 text-[var(--ds-gray-1000)]">{title}</p>
        <p className="mt-0.5 text-[12px] leading-4 text-[var(--ds-gray-700)]">{hint}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

/**
 * Segmented control for small enumerations (theme, a chart's range, a view mode): a radio group whose thumb is
 * liquid. Moving to another option, the thumb's leading edge springs ahead and the trailing edge follows, so it
 * visibly stretches across and gathers back into the new option, a little flatter while it is stretched.
 * Arrow keys, Home and End move the choice (roving focus); reduced motion jumps.
 */
export function Segmented<T extends string | number>({
  className,
  label,
  onChange,
  options,
  value,
}: {
  className?: string;
  /** What is being chosen, for screen readers ("Theme", "Range"). */
  label?: string;
  onChange: (next: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const motion = useRef<{ span: LiquidSpan | null; raf: number }>({ span: null, raf: 0 });
  const index = Math.max(0, options.findIndex((o) => o.value === value));

  const paint = useCallback((l: number, r: number, rest: number) => {
    const thumb = thumbRef.current;
    if (!thumb) return;
    const w = Math.max(8, r - l), stretch = Math.max(0, w / Math.max(1, rest) - 1);
    thumb.style.width = `${w.toFixed(2)}px`;
    thumb.style.transform = `translateX(${l.toFixed(2)}px) scaleY(${(1 - Math.min(0.14, stretch * 0.16)).toFixed(3)})`;
  }, []);

  const place = useCallback((instant: boolean) => {
    const b = buttons.current[index], m = motion.current;
    if (!b) return;
    const left = b.offsetLeft, right = b.offsetLeft + b.offsetWidth, rest = b.offsetWidth;
    cancelAnimationFrame(m.raf);
    if (instant || !m.span || reducedMotion()) {
      m.span = createSpan(left, right);
      paint(left, right, rest);
      return;
    }
    const span = m.span;
    aimSpan(span, left);
    let last = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const done = stepSpan(span, left, right, dt);
      paint(span.l.x, span.r.x, rest);
      m.raf = done ? 0 : requestAnimationFrame(frame);
    };
    m.raf = requestAnimationFrame(frame);
  }, [index, paint]);

  const placeRef = useRef(place);
  useLayoutEffect(() => {
    placeRef.current = place;
    place(false);
  }, [place]);

  // A new size (fonts arriving, a narrower screen) re-seats the thumb at once. Observed once, so a change of
  // option never re-creates the observer (its first callback would make the move instant).
  useEffect(() => {
    const el = groupRef.current;
    if (!el) return;
    let width = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      placeRef.current(true);
    });
    ro.observe(el);
    document.fonts?.ready.then(() => placeRef.current(true)).catch(() => {});
    const m = motion.current;
    return () => { ro.disconnect(); cancelAnimationFrame(m.raf); };
  }, []);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = options.length;
    const k = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + n) % n
      : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (k < 0) return;
    e.preventDefault();
    onChange(options[k].value);
    buttons.current[k]?.focus();
  };

  return (
    <div aria-label={label} className={cn("lq-seg", className)} ref={groupRef} role="radiogroup">
      <span aria-hidden="true" className="lq-seg-thumb" ref={thumbRef} />
      {options.map((option, i) => (
        <button
          aria-checked={i === index}
          className="outline-none focus-visible:shadow-[var(--ds-focus-ring)]"
          key={String(option.value)}
          onClick={() => onChange(option.value)}
          onKeyDown={(e) => onKey(e, i)}
          ref={(el) => { buttons.current[i] = el; }}
          role="radio"
          tabIndex={i === index ? 0 : -1}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
