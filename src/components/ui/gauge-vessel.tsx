"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { springSettled, stepSpring } from "@/lib/spring";

/**
 * Gauge, "vessel" variant: a small glass filled to the value. When the value changes the liquid springs to the
 * new level, its surface tilts with the motion and ripples, then it settles and stops. Colour is light only: a
 * tinted liquid and a glowing surface line; the number and the words stay neutral. Still under reduced motion.
 */
export function GaugeVessel({
  className,
  color = "var(--ds-gray-1000)",
  label,
  showValue = true,
  size = 84,
  word,
  unit,
  value,
}: {
  className?: string;
  /** The liquid's hue: a CSS colour or var(--token). */
  color?: string;
  label?: string;
  showValue?: boolean;
  /** The glass's height in px (its width follows, 58:84). */
  size?: number;
  /** A word for the state under the label ("Normal", "High"), with a dot of the same light. */
  word?: string;
  unit?: string;
  /** 0–100 */
  value: number;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const clip = `vessel-${useId().replace(/[^\w-]/g, "")}`;
  const liquidRef = useRef<SVGPathElement>(null);
  const surfaceRef = useRef<SVGPathElement>(null);
  const sim = useRef({ s: { x: clamped, v: 0 }, amp: 0.9, phase: 0, raf: 0 });

  useEffect(() => {
    const st = sim.current, target = clamped;
    const draw = () => {
      const y0 = 81 - (78 * Math.max(0, Math.min(100, st.s.x))) / 100;
      const tilt = Math.max(-5, Math.min(5, st.s.v * 0.12));
      let surf = "";
      for (let x = 1; x <= 57; x += 2) {
        const y = y0 + st.amp * Math.sin(x * 0.2 + st.phase) + (tilt * (x - 29)) / 26;
        surf += `${x === 1 ? "M" : " L"}${x} ${y.toFixed(2)}`;
      }
      surfaceRef.current?.setAttribute("d", surf);
      liquidRef.current?.setAttribute("d", `${surf} L57 86 L1 86 Z`);
    };
    cancelAnimationFrame(st.raf);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(target - st.s.x) < 0.01) {
      st.s = { x: target, v: 0 };
      draw();
      return;
    }
    st.amp = Math.min(5, st.amp + 3);
    let last = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      stepSpring(st.s, target, dt, 14, 0.92);
      st.amp = 0.9 + (st.amp - 0.9) * Math.exp(-dt * 1.1);
      st.phase += dt * 1.3;
      draw();
      st.raf = springSettled(st.s, target, 0.05) && st.amp < 0.95 ? 0 : requestAnimationFrame(frame);
    };
    st.raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(st.raf);
  }, [clamped]);

  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(clamped)}
      className={cn("inline-grid justify-items-center gap-0.5", className)}
      role="meter"
      style={{ "--c": color } as CSSProperties}
    >
      <svg aria-hidden="true" height={size} viewBox="0 0 58 84" width={(size * 58) / 84}>
        <defs>
          <clipPath id={clip}>
            <rect height="78" rx="15" width="52" x="3" y="3" />
          </clipPath>
        </defs>
        <rect className="lq-glass" height="78" rx="15" width="52" x="3" y="3" />
        <g clipPath={`url(#${clip})`}>
          <path className="lq-liquid" ref={liquidRef} />
          <path className="lq-surface" ref={surfaceRef} />
        </g>
      </svg>
      {showValue ? (
        <b className="mt-1 text-[18px] font-semibold leading-tight tabular-nums text-[var(--ds-gray-1000)]">
          {Math.round(clamped)}
          {unit ? <span className="ml-0.5 text-[12px] font-medium text-[var(--ds-gray-900)]">{unit}</span> : null}
        </b>
      ) : null}
      {label ? <span className="text-[12px] text-[var(--ds-gray-900)]">{label}</span> : null}
      {word ? (
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ds-gray-900)]">
          <span aria-hidden="true" className="lq-light size-[7px]" style={{ "--c": color } as CSSProperties} />
          {word}
        </span>
      ) : null}
    </div>
  );
}
