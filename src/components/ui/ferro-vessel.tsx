"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useFerro } from "@/lib/ferro";
import { stepSpring } from "@/lib/spring";

/**
 * A small vessel of ferrofluid filled to a share: a quiet accent beside a number ("72% of 50 GB"). The pool's
 * surface moves only a little; with the pointer over it a few Rosensweig cones rise where the pointer is, and
 * settle when it leaves. When the value changes the level springs to it. Ferrofluid engine: ink in light theme,
 * graphite in dark; a still frame under reduced motion, paused off screen.
 */
export function FerroVessel({
  className,
  height = 140,
  label,
  value,
  width = 88,
}: {
  className?: string;
  height?: number;
  /** What the level measures, for screen readers ("Storage used"). */
  label: string;
  /** 0–100 */
  value: number;
  width?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const level = useRef({ target: pct, s: { x: pct, v: 0 }, last: -1 });

  const ferro = useFerro(canvasRef, {
    name: "vessel",
    sim: { spacing: 3, gravity: 300 },
    look: { intensity: 0.5, dome: 5, shadow: 0 },
    pointerRadius: 40,
    pointerStrength: 0.6,
    stillAt: 0.5,
    layout(sim, _w, h) {
      sim.clear();
      const L = level.current;
      L.s = { x: L.target, v: 0 };
      sim.reservoir = { y: h * (1 - L.s.x / 100), cat: 0, stored: 0, spikes: 0, spikeSpacing: 9, spikeHeight: 6, spikeFromMagnets: 0, ripple: 0.9 };
    },
    script(sim, t) {
      const L = level.current, R = sim.reservoir;
      if (!R) return;
      const dt = L.last < 0 ? 0 : Math.min(0.05, t - L.last);
      L.last = t;
      stepSpring(L.s, L.target, dt, 20, 0.8);
      R.y = sim.height * (1 - Math.max(0, Math.min(100, L.s.x)) / 100);
      R.ripple = 0.9 + Math.min(2.5, Math.abs(L.s.v) * 0.05);
    },
  });

  useEffect(() => {
    level.current.target = pct;
    // Reduced motion: no loop is running, so settle at the new level and redraw the still frame.
    if (ferro.current?.isStill) ferro.current.relayout();
  }, [pct, ferro]);

  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(pct)}
      className={cn("relative shrink-0 overflow-hidden rounded-[12px] bg-[var(--ds-background-200)] shadow-[inset_0_0_0_1px_var(--ds-gray-alpha-300)]", className)}
      role="meter"
      style={{ height, width }}
    >
      <canvas aria-hidden="true" className="absolute inset-0 block size-full touch-pan-y" ref={canvasRef} />
    </div>
  );
}
