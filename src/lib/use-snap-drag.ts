"use client";

import { useEffect, useLayoutEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import { isSettled, projectSnap, rubberBand, stepSpring, velocityFromSamples, type Sample, type SpringState } from "@/lib/snap-physics";

type SnapOptions = {
  apply: (position: number) => void;
  count: number;
  /** 1: dragging right moves forward (a slider thumb). -1: dragging left moves forward (a strip under a marker). */
  direction?: 1 | -1;
  index: number;
  onCommit: (index: number) => void;
  onPreview?: (index: number) => void;
  /** A press that did not move: the clientX of the press (to jump to the step under it). */
  onTap?: (clientX: number) => void;
  pixelsPerStep: () => number;
};

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The mutable side of useSnapDrag: position, spring, pointer tracking. Lives outside React's render. */
class SnapEngine {
  options: SnapOptions;
  private state: SpringState;
  private target: number;
  private frame = 0;
  private last = 0;
  private preview: number;
  private drag: { id: number; moved: boolean; samples: Sample[]; startPos: number; startX: number } | null = null;
  wasDrag = false;

  constructor(options: SnapOptions) {
    this.options = options;
    this.state = { v: 0, x: options.index };
    this.target = options.index;
    this.preview = options.index;
  }

  configure(options: SnapOptions) {
    this.options = options;
  }

  private get max() {
    return Math.max(0, this.options.count - 1);
  }

  private tellPreview(position: number) {
    const step = Math.min(this.max, Math.max(0, Math.round(position)));
    if (step === this.preview) return;
    this.preview = step;
    this.options.onPreview?.(step);
  }

  private tick = (now: number) => {
    const dt = this.last ? Math.min(0.064, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.state = stepSpring(this.state, this.target, dt);
    if (isSettled(this.state, this.target)) {
      this.state = { v: 0, x: this.target };
      this.frame = 0;
      this.options.apply(this.target);
      return;
    }
    this.options.apply(this.state.x);
    this.frame = requestAnimationFrame(this.tick);
  };

  /** Spring to `step` (keeping the current velocity); `commit` reports it as the new value. */
  settleTo = (step: number, commit = true) => {
    this.target = step;
    this.tellPreview(step);
    if (commit) this.options.onCommit(step);
    if (reducedMotion()) {
      this.stop();
      this.state = { v: 0, x: step };
      this.options.apply(step);
      return;
    }
    if (!this.frame) {
      this.last = 0;
      this.frame = requestAnimationFrame(this.tick);
    }
  };

  /** The controlled index changed (a button, a key, the parent): glide there unless a finger holds it. */
  follow(index: number) {
    if (this.drag) return;
    if (this.target === index && Math.abs(this.state.x - index) < 0.001) {
      this.options.apply(index);
      return;
    }
    this.settleTo(index, false);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  down = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || this.drag) return;
    this.stop();
    this.state = { v: 0, x: this.state.x };
    this.wasDrag = false;
    this.drag = { id: event.pointerId, moved: false, samples: [{ t: event.timeStamp, x: this.state.x }], startPos: this.state.x, startX: event.clientX };
  };

  move = (event: ReactPointerEvent<HTMLElement>) => {
    const d = this.drag;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.startX;
    if (!d.moved) {
      if (Math.abs(dx) < 4) return;
      d.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const raw = d.startPos + ((this.options.direction ?? 1) * dx) / Math.max(1, this.options.pixelsPerStep());
    const position = rubberBand(raw, 0, this.max);
    this.state = { v: 0, x: position };
    d.samples.push({ t: event.timeStamp, x: raw });
    if (d.samples.length > 12) d.samples.shift();
    this.options.apply(position);
    this.tellPreview(position);
  };

  end = (event: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = this.drag;
    if (!d || d.id !== event.pointerId) return;
    this.drag = null;
    if (!d.moved) {
      if (!cancelled) this.options.onTap?.(event.clientX);
      return;
    }
    this.wasDrag = true;
    const velocity = cancelled ? 0 : velocityFromSamples(d.samples);
    this.state = { v: velocity, x: this.state.x };
    this.settleTo(projectSnap(this.state.x, velocity, 0, this.max));
  };
}

/**
 * Drag, flick and snap along one axis, like a camera mode picker: the position (in steps) follows the pointer,
 * a release carries on with the flick's momentum, then a spring settles it on a whole step. `apply` paints the
 * position straight onto the DOM every frame (no React render per frame); `onPreview` reports the step under
 * the pointer while it moves; `onCommit` fires when a drag or tap lands on a step. Under reduced motion every
 * move jumps straight to its step.
 */
export function useSnapDrag(options: SnapOptions) {
  const [engine] = useState(() => new SnapEngine(options));

  useLayoutEffect(() => {
    engine.configure(options);
  });

  useEffect(() => {
    engine.follow(options.index);
  }, [engine, options.index]);

  useEffect(() => () => engine.stop(), [engine]);

  return {
    /** Spread on the element people drag. */
    handlers: {
      onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => engine.end(event, true),
      onPointerDown: engine.down,
      onPointerMove: engine.move,
      onPointerUp: (event: ReactPointerEvent<HTMLElement>) => engine.end(event, false),
    },
    /** True when the last press was a drag, not a tap (so the click that follows it can be ignored). */
    lastWasDrag: () => engine.wasDrag,
    settleTo: engine.settleTo,
  };
}
