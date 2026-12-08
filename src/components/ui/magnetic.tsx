"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Pulls its child a little toward the pointer while hovered, then springs home: for the one call to action that
 * should feel alive. Only on hover-capable devices with motion allowed; otherwise a plain inline-flex wrapper.
 */
export function Magnetic({ children, className, strength = 0.3 }: { children: ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, raf = 0;
    // A damped spring, stepped once a frame; it stops when it has settled.
    const step = () => {
      const k = 0.16, d = 0.62;
      vx = (vx + (tx - x) * k) * d; vy = (vy + (ty - y) * k) * d; x += vx; y += vy;
      m.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(vx) + Math.abs(vy) > 0.05 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const move = (e: PointerEvent) => {
      const r = m.getBoundingClientRect();
      tx = (e.clientX - r.left - r.width / 2) * strength;
      ty = (e.clientY - r.top - r.height / 2) * strength;
      kick();
    };
    const leave = () => { tx = 0; ty = 0; kick(); };
    m.addEventListener("pointermove", move);
    m.addEventListener("pointerleave", leave);
    return () => {
      m.removeEventListener("pointermove", move);
      m.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
      m.style.transform = "";
    };
  }, [strength]);

  return <span className={cn("inline-flex will-change-transform", className)} ref={ref}>{children}</span>;
}
