/**
 * Small damped springs for liquid UI motion (the segmented thumb, the toggle knob, liquid fills and vessels).
 * Time is seconds; `stiffness` is k (1/s²) and `damping` the damping ratio ζ (1 = critical, < 1 one soft overshoot).
 * Semi-implicit Euler with sub-steps, so a long frame never explodes.
 */

export type Spring = { x: number; v: number };

export function stepSpring(s: Spring, target: number, dt: number, stiffness: number, damping = 1) {
  const c = 2 * Math.sqrt(stiffness) * damping;
  const n = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (stiffness * (target - s.x) - c * s.v) * h;
    s.x += s.v * h;
  }
  return s;
}

/** True when the spring sits on its target (within `eps` in position and speed). */
export const springSettled = (s: Spring, target: number, eps = 0.05) => Math.abs(target - s.x) < eps && Math.abs(s.v) < eps;

/** A one-dimensional liquid span (a thumb or a knob): its two edges are separate springs. */
export type LiquidSpan = { l: Spring; r: Spring; lead: "l" | "r" | null };

export const createSpan = (left: number, right: number): LiquidSpan => ({ l: { x: left, v: 0 }, r: { x: right, v: 0 }, lead: null });

/** Where the span goes next: the edge on the side it moves toward leads (stiff), the other one trails (soft). */
export function aimSpan(span: LiquidSpan, left: number) {
  span.lead = left > span.l.x ? "r" : left < span.l.x ? "l" : span.lead;
}

const LEAD = { k: 260, z: 0.86 };
const TRAIL = { k: 70, z: 0.92 };

/**
 * One step toward [left, right]. The leading edge arrives first and the trailing one follows, so the span
 * stretches on the way and gathers back into its own width at the end, like a drop pulled across.
 */
export function stepSpan(span: LiquidSpan, left: number, right: number, dt: number) {
  const lead = span.lead;
  const lk = lead === "l" ? LEAD : TRAIL, rk = lead === "r" ? LEAD : TRAIL;
  stepSpring(span.l, left, dt, lead ? lk.k : LEAD.k, lead ? lk.z : 1);
  stepSpring(span.r, right, dt, lead ? rk.k : LEAD.k, lead ? rk.z : 1);
  // A drop never turns inside out: keep a minimum width.
  if (span.r.x - span.l.x < 8) {
    const mid = (span.r.x + span.l.x) / 2;
    span.l.x = mid - 4; span.r.x = mid + 4;
  }
  const done = springSettled(span.l, left, 0.1) && springSettled(span.r, right, 0.1);
  if (done) { span.l = { x: left, v: 0 }; span.r = { x: right, v: 0 }; span.lead = null; }
  return done;
}
