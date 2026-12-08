"use client";

import { useEffect, useRef, useState } from "react";
import { Bird, Rows3 } from "lucide-react";
import { cn } from "@/lib/cn";
import { allocateDots, dotUnit } from "@/lib/dot-scale";
import { currentTheme } from "@/lib/theme";
import {
  ChartDot,
  ChartFoot,
  NumbersTable,
  formatCount,
  formatShare,
  resolveColor,
  tint,
  useFirstView,
  useOnScreen,
  useReducedMotion,
  useThemeVersion,
  useWidth,
} from "./chart-kit";

/**
 * A count as a flock: one small mark for every so many items. On first view the marks fly in as a loose,
 * drifting flock and then line up in rows, one row per group, so the share reads as rows of marks. "Let them
 * fly" sends them off again. The marks are birds by default; any glyph can stand in.
 *
 * - kind "colour": the group's colour, glowing at night (what the reader should notice).
 * - kind "plain": a quiet neutral fill (the bulk). "faint": a lighter neutral (unknown, not counted yet).
 * - kind "outline": an empty outline (gone, lost, closed).
 * Reduced motion: the rows, still, and no button.
 */

export type FlockKind = "colour" | "plain" | "faint" | "outline";

export type FlockGroup = {
  label: string;
  value: number;
  /** A CSS colour or var(--token). Groups without one are drawn in a neutral fill. */
  color?: string;
  /** How the marks look; default "colour" when the group has a colour, else "faint". */
  kind?: FlockKind;
};

/**
 * Traces one mark's outline around (0, 0), facing +x, `size` px across; the chart then fills or strokes it.
 * `flap` runs from -1 to 1 as wings beat; glyphs without wings ignore it.
 */
export type FlockGlyphDraw = (ctx: CanvasRenderingContext2D, size: number, flap: number) => void;
export type FlockGlyph = "bird" | "dot" | FlockGlyphDraw;

/** A swallow seen from above: round head, crescent wings bowed forward, short forked tail. */
const drawBird: FlockGlyphDraw = (g, size, flap) => {
  const s = size * 0.135, sw = 3.4 * (0.45 + 0.55 * Math.abs(flap));
  const q = (cx: number, cy: number, x: number, y: number) => g.quadraticCurveTo(cx * s, cy * s, x * s, y * s);
  g.moveTo(2.05 * s, 0);
  q(1.95, 0.5, 1.1, 0.5);
  q(1.1, sw * 0.75, -1.25, sw);
  q(-0.35, sw * 0.42, -0.55, 0.42);
  q(-1.3, 0.36, -2.15, 0.55);
  g.lineTo(-1.85 * s, 0);
  g.lineTo(-2.15 * s, -0.55 * s);
  q(-1.3, -0.36, -0.55, -0.42);
  q(-0.35, -sw * 0.42, -1.25, -sw);
  q(1.1, -sw * 0.75, 1.1, -0.5);
  q(1.95, -0.5, 2.05, 0);
  g.closePath();
};

const drawDot: FlockGlyphDraw = (g, size) => {
  g.moveTo(size * 0.3, 0);
  g.arc(0, 0, size * 0.3, 0, Math.PI * 2);
};

type Mark = { group: number; slot: number; x: number; y: number; vx: number; vy: number; heading: number; phase: number; beat: number; off: [number, number]; fx: number; fy: number };

type Layout = { width: number; height: number; pitch: number; narrow: boolean; labelTops: number[]; slots: { x: number; y: number }[][] };

const kindOf = (g: FlockGroup): FlockKind => g.kind ?? (g.color ? "colour" : "faint");

/** Rows of marks, one block per group; on narrow screens each label sits on its own line above its marks. */
function flockLayout(counts: readonly number[], width: number): Layout {
  const narrow = width < 640, pitch = narrow ? 17 : 22, labelWidth = narrow ? 0 : 240;
  const perLine = Math.max(1, Math.floor((width - labelWidth) / pitch)), rowGap = narrow ? 12 : 10;
  let y = 10;
  const labelTops: number[] = [], slots: { x: number; y: number }[][] = [];
  counts.forEach((n) => {
    if (narrow) { labelTops.push(y); y += 24; }
    const top = y;
    if (!narrow) labelTops.push(top + pitch / 2 - 11);
    slots.push(Array.from({ length: n }, (_, j) => ({ x: labelWidth + (j % perLine) * pitch + pitch / 2, y: top + Math.floor(j / perLine) * pitch + pitch / 2 })));
    y += Math.max(1, Math.ceil(n / perLine)) * pitch + rowGap;
  });
  return { width, height: Math.max(y, narrow ? 340 : 280), pitch, narrow, labelTops, slots };
}

export function FlockShare({
  className,
  glyph = "bird",
  groups,
  label,
  markLabel = "bird",
  markLabelPlural,
  note,
  perMark = "auto",
  unitLabel = "items",
}: {
  className?: string;
  /** "bird" (default), "dot", or your own outline: see FlockGlyphDraw. */
  glyph?: FlockGlyph;
  groups: readonly FlockGroup[];
  /** What is counted, for screen readers: "Bird species by IUCN status". */
  label: string;
  /** What one mark is called in the key: "bird", "dot", "person". */
  markLabel?: string;
  markLabelPlural?: string;
  /** Extra words for the line under the chart: where the numbers come from. */
  note?: string;
  /** Items per mark. "auto": a round number for about 230 marks (160 on phones). */
  perMark?: number | "auto";
  /** What the items are, plural: "species", "projects". */
  unitLabel?: string;
}) {
  const [frameRef, width] = useWidth<HTMLDivElement>();
  const [seenRef, seen] = useFirstView<HTMLDivElement>(0.25);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(canvasRef);
  const theme = useThemeVersion();
  const [flying, setFlying] = useState(true);

  const total = groups.reduce((s, g) => s + Math.max(0, g.value), 0);
  const narrow = width > 0 && width < 640;
  const per = perMark === "auto" ? dotUnit(total, narrow ? 160 : 230) : Math.max(1, Math.round(perMark));
  const counts = allocateDots(groups.map((g) => g.value), per);
  const countsKey = counts.join(",");
  const marks = counts.reduce((s, v) => s + v, 0);
  const layout = width ? flockLayout(counts, width) : null;
  const plural = markLabelPlural ?? `${markLabel}s`;
  const drawGlyph = glyph === "bird" ? drawBird : glyph === "dot" ? drawDot : glyph;
  const groupsKey = JSON.stringify(groups);

  // The simulation lives outside React: one object per canvas, fed with layout, colours and visibility.
  const sim = useRef<ReturnType<typeof createSim> | null>(null);
  useEffect(() => {
    const cv = canvasRef.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const s = createSim(cv, ctx, () => setFlying(false));
    sim.current = s;
    return () => { s.stop(); sim.current = null; };
  }, []);

  useEffect(() => { sim.current?.setGlyph(drawGlyph); }, [drawGlyph]);
  // Keyed on the counts' content, so a parent passing new but equal groups does not restart the flock.
  useEffect(() => {
    const next = countsKey.split(",").map(Number);
    if (width) sim.current?.setLayout(flockLayout(next, width), next);
  }, [countsKey, width]);
  useEffect(() => {
    const cv = canvasRef.current, s = sim.current;
    if (!cv || !s) return;
    const dark = currentTheme() === "dark", parsed = JSON.parse(groupsKey) as FlockGroup[];
    const ink = dark ? "hsla(0, 0%, 90%, 0.88)" : "hsla(0, 0%, 12%, 0.8)";
    s.setLook(dark, parsed.map((g) => {
      const kind = kindOf(g);
      if (kind === "colour") return { kind, fill: resolveColor(cv, g.color ?? "var(--ds-gray-700)") };
      if (kind === "outline") return { kind, fill: g.color ? resolveColor(cv, g.color) : ink };
      if (kind === "plain") return { kind, fill: dark ? "hsla(0, 0%, 78%, 0.6)" : "hsla(0, 0%, 28%, 0.55)" };
      return { kind, fill: dark ? "hsla(0, 0%, 62%, 0.42)" : "hsla(0, 0%, 45%, 0.4)" };
    }));
  }, [groupsKey, theme]);
  useEffect(() => { sim.current?.setVisible(onScreen); }, [onScreen]);
  useEffect(() => {
    const s = sim.current;
    if (!s) return;
    if (reduced) s.settle();
    else if (seen) s.begin();
  }, [seen, reduced]);

  const toggle = () => {
    const next = !flying;
    setFlying(next);
    sim.current?.setMode(next ? "fly" : "rows");
  };

  const missing = groups.filter((g, i) => g.value > 0 && !counts[i]).map((g) => g.label);
  const keyText = `Each ${markLabel} is ${formatCount(per)} ${per === 1 ? unitLabel.replace(/s$/, "") : unitLabel}, ${formatCount(marks)} ${plural} in all.${missing.length ? ` ${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} too small for a ${markLabel} and counted only in the list.` : ""}`;
  const showLabels = !flying || reduced;

  return (
    <div className={cn("flex flex-col gap-3", className)} ref={seenRef}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-[13px] text-[var(--ds-gray-900)]">{keyText}</p>
        {reduced ? null : (
          <button
            aria-pressed={flying}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)] px-3 py-1.5 text-[13px] font-medium text-[var(--ds-gray-1000)] outline-none transition-colors hover:bg-[var(--ds-gray-100)] focus-visible:shadow-[var(--ds-focus-ring)]"
            onClick={toggle}
            type="button"
          >
            {flying ? <Rows3 aria-hidden="true" className="size-3.5" /> : <Bird aria-hidden="true" className="size-3.5" />}
            {flying ? "Line them up" : "Let them fly"}
          </button>
        )}
      </div>
      <div className="relative w-full" ref={frameRef} style={{ height: layout?.height ?? 300 }}>
        <canvas
          aria-label={`${label}: ${formatCount(marks)} ${plural}, each ${formatCount(per)} ${unitLabel}. ${groups.map((g, i) => `${g.label} ${formatCount(g.value)}, ${counts[i]} ${counts[i] === 1 ? markLabel : plural}`).join("; ")}.`}
          className="absolute inset-0 block size-full"
          ref={canvasRef}
          role="img"
        />
        <div aria-hidden="true">
          {groups.map((g, i) => (
            <div
              className="absolute left-0 flex items-center gap-2 whitespace-nowrap text-[13px] text-[var(--ds-gray-900)] motion-safe:transition-[opacity,translate] motion-safe:duration-700"
              key={g.label}
              style={{ top: layout?.labelTops[i] ?? 0, opacity: showLabels && layout ? 1 : 0, translate: showLabels ? "0 0" : "-6px 0" }}
            >
              <ChartDot color={legendColor(g)} hollow={kindOf(g) === "outline"} />
              <span>{g.label}</span>
              <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{formatCount(g.value)}</b>
            </div>
          ))}
        </div>
      </div>
      <ChartFoot note={`${note ? `${note} · ` : ""}Rounded to whole ${plural} by largest remainder; the exact counts are in the rows and the table.`}>
        <NumbersTable
          caption={label}
          columns={["Group", unitLabel[0].toUpperCase() + unitLabel.slice(1), "Share", plural[0].toUpperCase() + plural.slice(1)]}
          rows={[
            ...groups.map((g, i) => [g.label, formatCount(g.value), formatShare(g.value, total), formatCount(counts[i])]),
            ["All", formatCount(total), "100%", formatCount(marks)],
          ]}
        />
      </ChartFoot>
    </div>
  );
}

function legendColor(g: FlockGroup) {
  const kind = kindOf(g);
  if (kind === "colour") return g.color;
  if (kind === "outline") return g.color ?? "var(--ds-gray-1000)";
  return tint("var(--ds-gray-1000)", kind === "plain" ? 62 : 36);
}

type Look = { kind: FlockKind; fill: string };
type Mode = "wait" | "intro" | "fly" | "rows";

/** The flock: marks steer towards a drifting flock while flying, and spring to their row slots otherwise. */
function createSim(cv: HTMLCanvasElement, g: CanvasRenderingContext2D, onLanded: () => void) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let marks: Mark[] = [], looks: Look[] = [], dark = false, layout: Layout | null = null, glyph: FlockGlyphDraw = drawBird;
  let mode: Mode = "wait", t0 = 0, raf = 0, last = 0, visible = false;

  const paint = () => {
    if (!layout) return;
    g.clearRect(0, 0, layout.width, layout.height);
    const size = layout.pitch;
    for (const m of marks) {
      const look = looks[m.group];
      if (!look) continue;
      g.save();
      g.translate(m.x, m.y);
      g.rotate(m.heading);
      g.beginPath();
      glyph(g, size, Math.cos(m.phase));
      if (look.kind === "outline") { g.lineWidth = 1.2; g.strokeStyle = look.fill; g.stroke(); }
      else {
        if (look.kind === "colour" && dark) { g.shadowColor = look.fill; g.shadowBlur = 8; }
        g.fillStyle = look.fill;
        g.fill();
      }
      g.restore();
    }
  };

  const step = (now: number) => {
    raf = 0;
    if (!layout) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const t = (now - t0) / 1000, W = layout.width, H = layout.height;
    if (mode === "intro" && t >= 3.2) { mode = "rows"; onLanded(); }
    const flying = mode === "fly" || mode === "intro";
    let moving = false;
    const cx = W * (0.5 + 0.28 * Math.sin(t * 0.23)), cy = H * (0.5 + 0.22 * Math.sin(t * 0.31 + 1));
    const rx = Math.min(W * 0.3, 260), ry = Math.min(H * 0.3, 110);
    for (const m of marks) {
      let tx: number, ty: number, k: number, damp: number;
      if (flying) { tx = cx + m.off[0] * rx * 2 + Math.sin(t * 0.5 + m.phase) * 14; ty = cy + m.off[1] * ry * 2 + Math.cos(t * 0.4 + m.phase) * 10; k = 1.6; damp = 1.5; }
      else { tx = m.fx; ty = m.fy; k = 9; damp = 6; }
      m.vx += ((tx - m.x) * k - m.vx * damp) * dt;
      m.vy += ((ty - m.y) * k - m.vy * damp) * dt;
      const speed = Math.hypot(m.vx, m.vy), cap = flying ? 220 : 520;
      if (speed > cap) { m.vx *= cap / speed; m.vy *= cap / speed; }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      // Heading turns at a limited rate towards the direction of travel; settled marks face right.
      const want = speed > 12 ? Math.atan2(m.vy, m.vx) : 0;
      const turn = Math.atan2(Math.sin(want - m.heading), Math.cos(want - m.heading));
      m.heading += turn * Math.min(1, dt * 5);
      // Wings beat in slow bursts while flying fast, then glide; settled marks fold to a still pose.
      const beating = flying ? Math.sin(t * 0.7 + m.phase * 2) > 0.2 : speed > 40;
      if (beating) m.phase += dt * 7 * m.beat;
      else m.phase += Math.atan2(Math.sin(-m.phase), Math.cos(-m.phase)) * Math.min(1, dt * 3);
      if (speed > 2 || Math.hypot(tx - m.x, ty - m.y) > 0.5) moving = true;
    }
    paint();
    if ((flying || moving) && visible) raf = requestAnimationFrame(step);
  };

  const wake = () => {
    if (!raf && visible && mode !== "wait") { last = 0; raf = requestAnimationFrame(step); }
  };

  return {
    setGlyph(next: FlockGlyphDraw) { glyph = next; paint(); },
    setLook(isDark: boolean, next: Look[]) { dark = isDark; looks = next; paint(); },
    setLayout(next: Layout, counts: readonly number[]) {
      const sameMarks = marks.length === counts.reduce((s, v) => s + v, 0) && counts.every((n, gi) => marks.filter((m) => m.group === gi).length === n);
      layout = next;
      if (!sameMarks) {
        seed = 7;
        marks = counts.flatMap((n, group) => Array.from({ length: n }, (_, slot) => ({
          group, slot, x: -40 - rnd() * 300, y: 0, vx: 0, vy: 0, heading: 0, phase: rnd() * 6.28, beat: 0.6 + rnd() * 0.5, off: [rnd() - 0.5, rnd() - 0.5] as [number, number], fx: 0, fy: 0,
        })));
        marks.forEach((m) => (m.y = next.height * 0.3 + m.off[1] * 120));
      }
      for (const m of marks) { const p = next.slots[m.group]?.[m.slot]; if (p) { m.fx = p.x; m.fy = p.y; } }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(next.width * dpr);
      cv.height = Math.round(next.height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Lined up and at rest: a new width moves every mark straight to its new slot.
      if (mode === "rows" && !raf) for (const m of marks) { m.x = m.fx; m.y = m.fy; m.vx = m.vy = 0; m.heading = 0; m.phase = 0; }
      paint();
      wake();
    },
    setVisible(next: boolean) { visible = next; if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    /** First view: fly in, then line up after a few seconds. */
    begin() { if (mode !== "wait") return; mode = "intro"; t0 = performance.now(); wake(); },
    /** Reduced motion: every mark in its slot, wings folded. */
    settle() {
      mode = "rows";
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      for (const m of marks) { m.x = m.fx; m.y = m.fy; m.vx = m.vy = 0; m.heading = 0; m.phase = 0; }
      paint();
    },
    setMode(next: "fly" | "rows") { if (!t0) t0 = performance.now(); mode = next; wake(); },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}
