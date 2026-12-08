"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Ferrofluid drop for states (liquid-and-ferro family; the status dot's drop is StatusDrop in status-drop.tsx).
 * - StateDrop (StatePanel / EmptyState look "ferro"): one dark liquid drop for an empty, loading or error panel. Resting it
 *   breathes; loading, its beads circle and gather; on an error it splits in two. Colour is light only, a soft
 *   glow behind it (grey, blue, red).
 * It stands still under reduced motion and runs no loop off screen or in a hidden tab.
 */

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type DropState = "empty" | "loading" | "error";

const GLOW: Record<DropState, string> = { empty: "var(--ds-gray-700)", loading: "var(--ds-blue-700)", error: "var(--ds-red-700)" };

function target(state: DropState, i: number, t: number): [number, number, number] {
  if (state === "loading") {
    const a = i * 1.257 + t * 0.0007 * (i % 2 ? 1 : -1.3), rr = 7 + Math.sin(t * 0.0011 + i) * 3;
    return [70 + Math.cos(a) * rr, 38 + Math.sin(a) * rr * 0.7, i === 0 ? 13 : 8.5];
  }
  if (state === "error") {
    const left = i < 3;
    return [left ? 46 + (i - 1) * 4 : 96 + (i - 3.5) * 4, 44 + (i % 2) * 2, i === 0 || i === 3 ? 11 : 6];
  }
  return [70 + (i - 2) * 1.5, 48 + Math.sin(t * 0.0008) * 0.8, i === 2 ? 11 : 6.5];
}

export function StateDrop({ className, state }: { className?: string; state: DropState }) {
  const id = useId().replace(/[^\w-]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const cs = [...svg.querySelectorAll<SVGCircleElement>("[data-goo] circle")];
    const P = cs.map(() => ({ x: 70, y: 46, r: 6, vx: 0, vy: 0 }));
    const place = (t: number, snap: boolean) => {
      cs.forEach((c, i) => {
        const p = P[i], [tx, ty, tr] = target(stateRef.current, i, t);
        if (snap) { p.x = tx; p.y = ty; p.r = tr; p.vx = p.vy = 0; } else {
          p.vx = (p.vx + (tx - p.x) * 0.03) * 0.86;
          p.vy = (p.vy + (ty - p.y) * 0.03) * 0.86;
          p.x += p.vx; p.y += p.vy; p.r += (tr - p.r) * 0.06;
        }
        c.setAttribute("cx", p.x.toFixed(2)); c.setAttribute("cy", p.y.toFixed(2)); c.setAttribute("r", p.r.toFixed(2));
      });
    };
    place(0, true);
    if (reduced()) {
      const mo = new MutationObserver(() => place(0, true));
      mo.observe(svg, { attributes: true, attributeFilter: ["data-state"] });
      return () => mo.disconnect();
    }
    let raf = 0, onScreen = false;
    const frame = (t: number) => { place(t, false); raf = requestAnimationFrame(frame); };
    const wake = () => { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame); };
    const sleep = () => { cancelAnimationFrame(raf); raf = 0; };
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); else sleep(); });
    io.observe(svg);
    const vis = () => (document.hidden ? sleep() : wake());
    document.addEventListener("visibilitychange", vis);
    return () => { sleep(); io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);

  const split = state === "error";
  const glow = { fill: GLOW[state], opacity: state === "empty" ? 0.25 : 0.65 };
  return (
    <svg aria-hidden="true" className={cn("lq-state", className)} data-state={state} ref={svgRef} viewBox="0 0 140 72">
      <defs>
        <filter height="160%" id={`${id}-goo`} width="160%" x="-30%" y="-30%">
          <feGaussianBlur in="SourceGraphic" result="b" stdDeviation="4.2" />
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
        <filter height="260%" id={`${id}-soft`} width="260%" x="-80%" y="-80%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <g className="lq-state-glow" filter={`url(#${id}-soft)`}>
        <circle cx={split ? 46 : 70} cy={split ? 44 : state === "loading" ? 38 : 48} r={split ? 13 : state === "loading" ? 20 : 12} style={glow} />
        <circle cx={split ? 96 : 70} cy={split ? 44 : state === "loading" ? 38 : 48} r={split ? 13 : state === "loading" ? 20 : 12} style={glow} />
      </g>
      <g className="lq-state-goo" data-goo="" filter={`url(#${id}-goo)`}>
        {[0, 1, 2, 3, 4].map((i) => <circle cx="70" cy="46" key={i} r="6" />)}
      </g>
    </svg>
  );
}
