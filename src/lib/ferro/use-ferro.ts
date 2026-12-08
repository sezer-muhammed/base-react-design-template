"use client";

import { useEffect, useRef, type DependencyList, type RefObject } from "react";
import { currentTheme, subscribeTheme } from "@/lib/theme";
import { Ferro, type FerroOptions } from "./engine";
import type { DarkLook } from "./render";

/** The template's spectrum, as light in the dark theme (rims and glints). Read from the tokens on every theme change. */
export const FERRO_SPECTRUM = [
  "var(--ds-red-700)",
  "var(--ds-orange-700)",
  "var(--ds-amber-700)",
  "var(--ds-green-700)",
  "var(--ds-teal-700)",
  "var(--ds-sky-700)",
  "var(--ds-indigo-700)",
  "var(--ds-purple-700)",
];

export type UseFerroOptions = Omit<FerroOptions, "canvas"> & {
  /** Dark-theme body: "graphite" (default: ≥ 3:1 everywhere, calmest), "mercury" or "glow" (lit from within). */
  darkLook?: DarkLook;
  /** false: no engine (e.g. until the element is first seen). */
  enabled?: boolean;
  /** Called once the engine exists (and again after it is re-created). */
  onReady?: (ferro: Ferro) => void;
};

/**
 * Runs a ferrofluid accent on `canvasRef` while the component is mounted. The engine follows the page theme
 * (light: ink with white glints; dark: the chosen dark look with the spectrum as light), pauses off screen and
 * in a hidden tab, and draws one still frame under reduced motion. Re-created when `deps` change.
 */
export function useFerro(canvasRef: RefObject<HTMLCanvasElement | null>, options: UseFerroOptions, deps: DependencyList = []): RefObject<Ferro | null> {
  const ferro = useRef<Ferro | null>(null);
  const opts = useRef(options);
  // Keep the latest callbacks without re-creating the engine (an effect, so the ref is not written in render).
  useEffect(() => {
    opts.current = options;
  });
  const enabled = options.enabled ?? true;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const { darkLook = "graphite", onReady, look, script, layout, ...rest } = opts.current;
    const f = new Ferro({
      ...rest,
      canvas,
      look: { theme: currentTheme(), spectrum: FERRO_SPECTRUM, darkLook, ...look },
      script: script ? (sim, t) => opts.current.script?.(sim, t) : undefined,
      layout: layout ? (sim, w, h) => opts.current.layout?.(sim, w, h) : undefined,
    });
    ferro.current = f;
    f.start();
    onReady?.(f);
    const stop = subscribeTheme(() => f.setLook({ theme: currentTheme() }));
    return () => {
      stop();
      f.destroy();
      if (ferro.current === f) ferro.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasRef, enabled, ...deps]);

  return ferro;
}
