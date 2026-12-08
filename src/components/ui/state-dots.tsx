"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useOnScreen, useReducedMotion } from "@/components/ui/charts/chart-kit";
import { gatheringDotTarget, GATHERING_DOT_COUNT, type GatheringState } from "@/lib/gathering-dots";
import styles from "./state-panel.module.css";

/**
 * Eight dots that say the state by how they move: they drift loosely when there is nothing yet, gather into a
 * slowly turning ring while loading, and fall apart with one gone red on an error. A soft spring carries them
 * from one shape to the next. The loop runs only on screen in a visible tab; under reduced motion the dots
 * simply sit in their shape.
 */
export function StateDots({ errorColor, loadingColor, state }: { errorColor: string; loadingColor: string; state: GatheringState }) {
  const box = useRef<HTMLSpanElement>(null);
  const onScreen = useOnScreen(box);
  const reduced = useReducedMotion();
  const sim = useRef(Array.from({ length: GATHERING_DOT_COUNT }, (_, i) => ({ x: 10 + i * 14, y: 40, vx: 0, vy: 0 })));

  useEffect(() => {
    const dots = Array.from(box.current?.children ?? []) as HTMLElement[];
    const place = (t: number, snap: boolean) => {
      dots.forEach((dot, i) => {
        const p = sim.current[i];
        const [tx, ty] = gatheringDotTarget(state, i, t);
        if (snap) {
          p.x = tx; p.y = ty; p.vx = 0; p.vy = 0;
        } else {
          p.vx = (p.vx + (tx - p.x) * 0.035) * 0.86;
          p.vy = (p.vy + (ty - p.y) * 0.035) * 0.86;
          p.x += p.vx;
          p.y += p.vy;
        }
        dot.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`;
      });
    };
    if (reduced || !onScreen) {
      place(0, reduced);
      return;
    }
    let raf = 0;
    const frame = (t: number) => {
      place(t, false);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [state, onScreen, reduced]);

  return (
    <span aria-hidden="true" className={styles.dots} ref={box}>
      {Array.from({ length: GATHERING_DOT_COUNT }, (_, i) => {
        const c = state === "loading" ? loadingColor : state === "error" && i === 3 ? errorColor : "var(--ds-gray-700)";
        return <span key={i} style={{ "--c": c } as CSSProperties} />;
      })}
    </span>
  );
}
