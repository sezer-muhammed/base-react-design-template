"use client";

import { useRef } from "react";
import { showGlyphs, useFerro } from "@/lib/ferro";

/**
 * The motion lab's ferrofluid tile: a pool of ferrofluid and a grid of magnets that writes the local time,
 * Fetch-style, as bead chains with waists. Each minute the fluid flows from the old digits to the new ones; the
 * pointer is a magnet too. Ink with white glints in light theme, graphite with a spectral rim in dark.
 */
export function FerroLabScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shown = useRef("");

  useFerro(canvasRef, {
    name: "motion lab",
    sim: { spacing: 4.4, gravity: 220 },
    look: { dome: 7, intensity: 0.6, shadow: 0.45 },
    pointerRadius: 110,
    pointerStrength: 0.7,
    stillAt: 6,
    layout(sim, w, h) {
      sim.clear();
      shown.current = "";
      sim.reservoir = { y: h - 22, cat: 0, stored: 900, spikes: 0, spikeSpacing: 11, spikeHeight: 5, spikeFromMagnets: 0, ripple: 0.4 };
    },
    script(sim) {
      const d = new Date();
      const text = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      if (text === shown.current) return;
      shown.current = text;
      const gw = Math.min(sim.width - 40, 400), gh = Math.min(sim.height - 64, 150);
      showGlyphs(sim, text, { x: (sim.width - gw) / 2, y: 18, w: gw, h: gh }, 10);
    },
  });

  return <canvas aria-label="The local time written in ferrofluid" className="absolute inset-0 block size-full touch-pan-y" ref={canvasRef} role="img" />;
}
