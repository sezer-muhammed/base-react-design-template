"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { springSettled, stepSpring } from "@/lib/spring";

const H = 12;

/** The liquid's front: a softly waving edge at `x` px, `amp` px deep. */
function liquidPath(x: number, amp: number, phase: number) {
  let edge = "", fill = "M0 0";
  for (let y = 0; y <= H; y += 2) {
    const ex = Math.max(0, x + amp * Math.sin(y * 0.52 + phase) - amp);
    edge += `${y ? " L" : "M"}${ex.toFixed(2)} ${y}`;
    fill += ` L${ex.toFixed(2)} ${y}`;
  }
  return { edge, fill: `${fill} L0 ${H} Z` };
}

/** A capsule of liquid that springs to the new level when the value changes, ripples, and settles. */
function LiquidCapsule({ pct }: { pct: number }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const fillRef = useRef<SVGPathElement>(null);
  const edgeRef = useRef<SVGPathElement>(null);
  const sim = useRef({ s: { x: pct, v: 0 }, amp: 0.7, phase: 0, raf: 0, width: 0 });

  useEffect(() => {
    const svg = svgRef.current, st = sim.current;
    if (!svg) return;
    const draw = () => {
      const W = st.width || svg.clientWidth || 80;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const { edge, fill } = liquidPath((Math.max(0, Math.min(100, st.s.x)) / 100) * W, st.amp, st.phase);
      fillRef.current?.setAttribute("d", fill);
      edgeRef.current?.setAttribute("d", edge);
      if (edgeRef.current) edgeRef.current.style.opacity = st.s.x <= 0.5 || st.s.x >= 99.5 ? "0" : "1";
    };
    const ro = new ResizeObserver(([e]) => { st.width = e.contentRect.width; draw(); });
    ro.observe(svg);
    const target = pct;
    cancelAnimationFrame(st.raf);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(target - st.s.x) < 0.01) {
      st.s = { x: target, v: 0 };
      draw();
      return () => ro.disconnect();
    }
    st.amp = Math.min(3, st.amp + Math.abs(target - st.s.x) * 0.12);
    let last = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      stepSpring(st.s, target, dt, 60, 0.82);
      st.amp = 0.7 + (st.amp - 0.7) * Math.exp(-dt * 1.6);
      st.phase += dt * (1.4 + st.amp * 0.6);
      draw();
      st.raf = springSettled(st.s, target, 0.05) && st.amp < 0.75 ? 0 : requestAnimationFrame(frame);
    };
    st.raf = requestAnimationFrame(frame);
    return () => { ro.disconnect(); cancelAnimationFrame(st.raf); };
  }, [pct]);

  return (
    <span className="lq-cap flex-1">
      <svg aria-hidden="true" preserveAspectRatio="none" ref={svgRef}>
        <path className="lq-fill" ref={fillRef} />
        <path className="lq-edge" ref={edgeRef} />
      </svg>
    </span>
  );
}

/** Ten dots, each a tenth; the last one fills partly and glows in the status colour. */
function FewDots({ pct }: { pct: number }) {
  const full = Math.floor(pct / 10), part = (pct % 10) / 10;
  const head = pct >= 100 ? 9 : part > 0 ? full : full - 1;
  return (
    <span aria-hidden="true" className="lq-dots flex-1">
      {Array.from({ length: 10 }, (_, k) => (
        <i data-head={k === head ? "" : undefined} key={k} style={{ "--f": k < full ? 1 : k === full ? part : 0 } as CSSProperties} />
      ))}
    </span>
  );
}

/**
 * Inline progress for table cells and lists. NaN-safe: clamps to 0–100 and writes "—" for a missing value.
 * - "liquid" (default): a capsule of liquid in the status colour; when the value changes it springs to the new
 *   level and its front ripples, then settles.
 * - "dots": ten large dots, each a tenth; the leading dot glows in the status colour.
 * Colour is light only (a tinted fill, a glowing edge); the number beside it stays neutral.
 */
export function ProgressCell({
  className,
  color = "var(--ds-gray-1000)",
  label,
  showValue = false,
  value,
  variant = "liquid",
}: {
  className?: string;
  /** The status hue: a CSS colour or var(--token). */
  color?: string;
  /** What is progressing, for screen readers. */
  label?: string;
  showValue?: boolean;
  value: number;
  variant?: "liquid" | "dots";
}) {
  // Coerce + clamp so a missing/NaN value never produces an invalid level and never overflows the track.
  const known = Number.isFinite(value);
  const pct = Math.max(0, Math.min(100, known ? value : 0));

  return (
    <span
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={known ? Math.round(pct) : undefined}
      className={cn("inline-flex w-[104px] items-center gap-2", className)}
      role="progressbar"
      style={{ "--c": color } as CSSProperties}
    >
      {variant === "dots" ? <FewDots pct={pct} /> : <LiquidCapsule pct={pct} />}
      {showValue ? (
        <span className="w-8 text-[11px] tabular-nums text-[var(--ds-gray-900)]">
          {known ? `${value}%` : "—"}
        </span>
      ) : null}
    </span>
  );
}
