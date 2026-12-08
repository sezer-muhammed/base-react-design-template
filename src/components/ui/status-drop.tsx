"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * StatusDrop (StatusSignal variant "ferro", liquid-and-ferro family): a ferrofluid drop of the state's light.
 * When the state's colour changes, a new drop falls into place, squashes once and settles (a damped spring, one
 * soft overshoot). Still under reduced motion.
 */
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function StatusDrop({ className, color, label }: { className?: string; color: string; label?: string }) {
  const groupRef = useRef<SVGGElement>(null);
  const first = useRef(true);
  const a11y = label ? { "aria-label": label, role: "img" as const } : { "aria-hidden": true as const };

  useLayoutEffect(() => {
    const g = groupRef.current;
    if (!g) return;
    const paint = (x: number, y: number) => {
      const sx = 1 + 0.22 * x, sy = 1 - 0.28 * x;
      g.setAttribute("transform", `translate(10 16) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-10 -16) translate(0 ${y.toFixed(2)})`);
    };
    if (first.current || reduced()) { first.current = false; paint(0, 0); return; }
    // Fall first (critically damped), then the squash spring (slightly underdamped: one soft settle).
    let x = -1, v = 0, y = -6, vy = 0, last = 0, raf = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0.016;
      last = now;
      vy += (-90 * y - 19 * vy) * dt; y += vy * dt;
      v += (-150 * x - 17 * v) * dt; x += v * dt;
      const done = Math.abs(x) < 0.002 && Math.abs(v) < 0.002 && Math.abs(y) < 0.01 && Math.abs(vy) < 0.01;
      paint(done ? 0 : x, done ? 0 : y);
      raf = done ? 0 : requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [color]);

  return (
    <svg {...a11y} className={cn("lq-sdrop", className)} style={{ "--c": color } as CSSProperties} viewBox="0 0 20 20">
      <ellipse className="lq-sdrop-sh" cx="10" cy="16.6" rx="5" ry="1.1" />
      <g ref={groupRef}>
        <ellipse className="lq-sdrop-body" cx="10" cy="11" rx="5.4" ry="5" />
        <ellipse className="lq-sdrop-hi" cx="8.2" cy="9.1" rx="1.7" ry="1.1" />
      </g>
    </svg>
  );
}

