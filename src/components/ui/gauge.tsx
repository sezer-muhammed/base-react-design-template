"use client";

import type { CSSProperties } from "react";
import { useFirstView, useReducedMotion } from "@/components/ui/charts/chart-kit";
import { GaugeVessel } from "@/components/ui/gauge-vessel";
import { cn } from "@/lib/cn";
import { gaugeValue } from "@/lib/data-display";
import styles from "./gauge.module.css";

/**
 * A gauge for a share out of 100. Colour is only light: on the ring, or on the cap at the end of the arc.
 * - "ring" (default): a ring clock. Each value is a ring swept from twelve o'clock; several sit inside one
 *   another (`rings`), with a legend beside them. One value shows its number in the middle.
 * - "arc": a thin 270° arc with a glowing cap at the value, the number in the middle, then the label and a
 *   state word with a dot of light.
 * - "vessel": a small glass that fills to the value; it springs and sways once when the value changes
 *   (gauge-vessel.tsx; `size` is the glass's height).
 * More looks are added here as variants.
 * Rings sweep in once on first view; the arc follows its value on a spring; both are still under reduced motion.
 */
export type GaugeVariant = "ring" | "arc" | "vessel";

export type GaugeRing = {
  label: string;
  /** 0–100 */
  value: number;
  /** A CSS colour or var(--token); neutral ink by default. */
  color?: string;
};

type GaugeProps = {
  className?: string;
  /** The light's colour. Defaults to neutral ink; pass a --ds-*-700 for a status gauge. */
  color?: string;
  label?: string;
  /** Several values as rings inside one another ("ring" only). Overrides value/label/color. */
  rings?: readonly GaugeRing[];
  /** Width of the dial in px. */
  size?: number;
  /** Show the numeric value in the middle. */
  showValue?: boolean;
  /** Ring thickness in the 104-unit dial ("ring" only). */
  strokeWidth?: number;
  unit?: string;
  /** 0–100 */
  value?: number;
  variant?: GaugeVariant;
  /** A state word under the label, beside a dot of light: "Normal", "Ready". */
  word?: string;
};

const INK = "var(--ds-gray-1000)";

export function Gauge({ variant = "ring", ...props }: GaugeProps) {
  if (variant === "arc") return <ArcGauge {...props} />;
  if (variant === "vessel") {
    const { className, color, label, showValue, size, unit, value = 0, word } = props;
    return <GaugeVessel className={className} color={color} label={label} showValue={showValue} size={size} unit={unit} value={value} word={word} />;
  }
  return <RingClock {...props} />;
}

function StateWord({ color, word }: { color: string; word: string }) {
  return (
    <span className={styles.state}>
      <span aria-hidden="true" className="light-dot" style={{ "--c": color } as CSSProperties} />
      {word}
    </span>
  );
}

function RingClock({
  className,
  color = INK,
  label,
  rings: given,
  showValue = true,
  size = 96,
  strokeWidth = 8,
  unit = "%",
  value = 0,
  word,
}: Omit<GaugeProps, "variant">) {
  const [ref, seenOnce] = useFirstView<HTMLDivElement>(0.3);
  const reduced = useReducedMotion();
  const seen = seenOnce || reduced;
  const rings = given?.length ? given : [{ color, label: label ?? "Value", value }];
  const single = rings.length === 1;
  const gap = strokeWidth + 5;
  const r0 = 52 - strokeWidth / 2 - 2;

  const dial = (
    <div className={styles.dial} style={{ width: size }}>
      <svg aria-hidden="true" viewBox="0 0 104 104">
        <g transform="rotate(-90 52 52)">
          {rings.map((ring, i) => {
            const r = r0 - i * gap;
            if (r <= strokeWidth / 2) return null;
            const v = gaugeValue(ring.value);
            return (
              <g key={ring.label}>
                <circle className={styles.track} cx="52" cy="52" r={r} strokeWidth={strokeWidth} />
                <circle
                  className={styles.arc}
                  cx="52"
                  cy="52"
                  pathLength={100}
                  r={r}
                  strokeWidth={strokeWidth}
                  style={{ "--c": ring.color ?? INK, "--d": `${i * 180}ms`, strokeDasharray: `${seen ? v : 0} 100` } as CSSProperties}
                />
              </g>
            );
          })}
        </g>
      </svg>
      {single && showValue ? (
        <div className={styles.mid}>
          <span className={styles.big}>
            {Math.round(gaugeValue(rings[0].value))}
            {unit ? <span className={styles.unit}>{unit}</span> : null}
          </span>
        </div>
      ) : null}
    </div>
  );

  if (single) {
    const v = Math.round(gaugeValue(rings[0].value));
    return (
      <div
        aria-label={label ?? "Gauge"}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={v}
        aria-valuetext={`${v}${unit ?? ""}${word ? `, ${word}` : ""}`}
        className={cn(styles.root, className)}
        ref={ref}
        role="meter"
      >
        {dial}
        {label ? <span className={styles.label}>{label}</span> : null}
        {word ? <StateWord color={rings[0].color ?? INK} word={word} /> : null}
      </div>
    );
  }

  return (
    <div className={cn(styles.root, styles.clock, className)} ref={ref} role="group" aria-label={label ?? "Gauge"}>
      {dial}
      <ul className={styles.legend}>
        {rings.map((ring) => {
          const v = Math.round(gaugeValue(ring.value));
          return (
            <li key={ring.label}>
              <span aria-hidden="true" className="light-dot" style={{ "--c": ring.color ?? INK } as CSSProperties} />
              <b>
                {v}
                {unit}
              </b>
              <span>{ring.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const ARC = "M23.13 72.87 A38 38 0 1 1 76.87 72.87";

function ArcGauge({ className, color = INK, label, showValue = true, size = 96, unit = "%", value = 0, word }: Omit<GaugeProps, "variant">) {
  const [ref, seenOnce] = useFirstView<HTMLDivElement>(0.3);
  const reduced = useReducedMotion();
  const seen = seenOnce || reduced;
  const v = gaugeValue(value);
  const shown = seen ? v : 0;

  return (
    <div
      aria-label={label ?? "Gauge"}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(v)}
      aria-valuetext={`${Math.round(v)}${unit ?? ""}${word ? `, ${word}` : ""}`}
      className={cn(styles.root, className)}
      ref={ref}
      role="meter"
      style={{ "--c": color } as CSSProperties}
    >
      <div className={styles.dial} style={{ width: Math.round(size * 1.2) }}>
        <svg aria-hidden="true" viewBox="0 0 100 80">
          <path className={styles.arcTrack} d={ARC} strokeWidth={2.5} />
          <path className={styles.arcValue} d={ARC} pathLength={100} strokeWidth={2.5} style={{ strokeDasharray: `${shown} 100` }} />
          <g className={styles.cap} style={{ transform: `rotate(${(270 * shown) / 100}deg)` }}>
            <circle cx="23.13" cy="72.87" r="3.6" />
          </g>
        </svg>
        {showValue ? (
          <div className={styles.arcMid}>
            <span className={styles.big}>
              {Math.round(v)}
              {unit ? <span className={styles.unit}>{unit}</span> : null}
            </span>
          </div>
        ) : null}
      </div>
      {label ? <span className={cn(styles.label, "-mt-1")}>{label}</span> : null}
      {word ? <StateWord color={color} word={word} /> : null}
    </div>
  );
}
