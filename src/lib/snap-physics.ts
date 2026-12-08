/**
 * Small physics for controls you can drag and flick: a damped spring, a velocity estimate from pointer samples,
 * and where a flick lands once its momentum runs out (snapped to a whole step). Positions are in steps (page 0,
 * page 1…), not pixels, so the same maths drives a slider thumb and a strip of numbers. Pure functions; the
 * DOM side lives in `use-snap-drag.ts`.
 */

export type SpringState = { v: number; x: number };

/** Stiffness and damping of the calm spring used across the template (slightly under critical: one soft settle). */
export const SPRING = { damping: 26, stiffness: 190 } as const;

/** Advance a damped spring toward `target` by `dt` seconds (semi-implicit Euler in small sub-steps, so it is stable). */
export function stepSpring(state: SpringState, target: number, dt: number, spring: { damping: number; stiffness: number } = SPRING): SpringState {
  let { v, x } = state;
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    const a = -spring.stiffness * (x - target) - spring.damping * v;
    v += a * h;
    x += v * h;
  }
  return { v, x };
}

/** True once the spring is close enough to `target` and slow enough that one more frame would not be seen. */
export function isSettled(state: SpringState, target: number, epsilon = 0.002) {
  return Math.abs(state.x - target) < epsilon && Math.abs(state.v) < epsilon * 10;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Past either end the position gives way less and less, like a strip pulled beyond its last item. `give` is how
 * far one step of overscroll travels; the result never moves more than one step past the end.
 */
export function rubberBand(position: number, min: number, max: number, give = 0.35) {
  if (position < min) return min - (1 - 1 / ((min - position) * give + 1));
  if (position > max) return max + (1 - 1 / ((position - max) * give + 1));
  return position;
}

export type Sample = { t: number; x: number };

/** Steps per second from the pointer samples of the last `windowMs` (a straight line through the first and last). */
export function velocityFromSamples(samples: readonly Sample[], windowMs = 100) {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  let first = last;
  for (let i = samples.length - 2; i >= 0; i -= 1) {
    if (last.t - samples[i].t > windowMs) break;
    first = samples[i];
  }
  const dt = (last.t - first.t) / 1000;
  return dt > 0 ? (last.x - first.x) / dt : 0;
}

/**
 * Where a flick released at `position` with `velocity` (steps per second) comes to rest: momentum carries it on
 * for about `decay` seconds' worth of travel, then it snaps to the nearest whole step inside [min, max].
 */
export function projectSnap(position: number, velocity: number, min: number, max: number, decay = 0.12) {
  return clamp(Math.round(position + velocity * decay), min, max);
}
