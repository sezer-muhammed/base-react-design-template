"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { spreadLabels } from "@/lib/chart-scales";
import { padTree, treeDepth, type ChartNode, type PaddedNode } from "@/lib/flow-layout";
import { ringLayout, type RingArc } from "@/lib/ring-layout";
import {
  ChartDot,
  ChartFoot,
  NEUTRAL_FILL,
  NumbersTable,
  formatCount,
  formatShare,
  motionState,
  tint,
  useFirstView,
  useReducedMotion,
  useWidth,
} from "./chart-kit";
import styles from "./part-charts.module.css";

/**
 * RingClock: a whole as concentric rings, the first split inside, the finest outside. The rings sweep in
 * from twelve o'clock like a clock hand. Point at an arc or a row of the list and its family lights up and
 * the centre names it. "Open up" gives the chosen small parts most of the circle so they can be read; the
 * chart then says plainly that it is no longer to scale.
 */

const TAU = Math.PI * 2;
const A0 = -Math.PI / 2;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeZoom = (k: number) => 1 - (1 - k) ** 4;

/** Ring radii as fractions of R, inner to outer: the first ring thin, the outer one a little narrower than the middle. */
function ringRadii(depth: number) {
  const weights = Array.from({ length: depth }, (_, i) => (i === 0 && depth > 2 ? 0.66 : i === depth - 1 && depth > 1 ? 0.87 : 1));
  const gap = 0.03, room = 0.44 - gap * (depth - 1), sum = weights.reduce((s, w) => s + w, 0);
  let r = 0.56;
  return weights.map((w) => {
    const r0 = r, r1 = r + (w / sum) * room;
    r = r1 + gap;
    return [r0, r1] as const;
  });
}

function arcPath(r0: number, r1: number, a0: number, a1: number, limit: number) {
  const end = Math.min(a1, limit);
  if (end <= a0 + 1e-6) return "";
  const big = end - a0 > Math.PI ? 1 : 0;
  const P = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
  return `M${P(r1, a0)}A${r1},${r1} 0 ${big} 1 ${P(r1, end)}L${P(r0, end)}A${r0},${r0} 0 ${big} 0 ${P(r0, a0)}Z`;
}

export type RingCentre = { value: ReactNode; label: ReactNode };

export function RingClock({
  centre,
  className,
  format = formatCount,
  label,
  note,
  openCentre,
  openIds = [],
  openLabel = "Open up the small slices",
  root,
  share = (node) => formatShare(node.value, root.value),
  trueLabel = "True scale",
  unitLabel = "items",
}: {
  /** What the centre says when nothing is in focus. Default: the whole. */
  centre?: RingCentre;
  className?: string;
  format?: (value: number) => string;
  label: string;
  /** A line under the rings, e.g. what each ring is. */
  note?: ReactNode;
  /** What the centre says when opened up. */
  openCentre?: RingCentre;
  /** Leaves (by id) that "Open up" magnifies to three quarters of the circle. With none, the toggle only widens slivers. */
  openIds?: readonly string[];
  openLabel?: string;
  /** The whole, as a tree; depth 1 is the inner ring, leaves the outer one. */
  root: ChartNode;
  /** A node's share as written in the list and the centre. Default: of the whole. Return "–" where a share means nothing. */
  share?: (node: ChartNode) => string;
  trueLabel?: string;
  unitLabel?: string;
}) {
  const [frameRef, seen] = useFirstView<HTMLDivElement>(0.25);
  const [dialRef, W] = useWidth<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [sweep, setSweep] = useState(0);
  const [zoom, setZoom] = useState(0);
  const [opened, setOpened] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const zoomRaf = useRef(0);
  const zoomNow = useRef(0);

  // The hand sweeps the rings in once, on first view.
  useEffect(() => {
    if (!seen || reduced) return;
    let raf = 0;
    const t0 = performance.now(), dur = 2400;
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      setSweep(easeOut(k));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, reduced]);
  useEffect(() => () => cancelAnimationFrame(zoomRaf.current), []);

  const setOpen = (next: boolean) => {
    setOpened(next);
    cancelAnimationFrame(zoomRaf.current);
    const from = zoomNow.current, to = next ? 1 : 0, dur = reduced ? 0 : 900;
    let t0 = -1;
    const step = (now: number) => {
      if (t0 < 0) t0 = now;
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      zoomNow.current = from + (to - from) * easeZoom(k);
      setZoom(zoomNow.current);
      if (k < 1) zoomRaf.current = requestAnimationFrame(step);
    };
    zoomRaf.current = requestAnimationFrame(step);
  };

  const shownSweep = reduced ? 1 : sweep;
  // A copy that carries a shallow leaf outward is still that leaf: shares are asked for the original.
  const shareOf = (n: ChartNode | PaddedNode) => share({ ...n, id: "origin" in n ? n.origin : n.id } as ChartNode);
  const { arcs, depth } = ringLayout(root, { open: zoom, openIds });
  const tree = padTree(root);
  const narrow = W > 0 && W < 480;
  // Leader labels carry names when they fit beside a good-sized ring, codes otherwise (the list keeps the names).
  // The ring leaves room on both sides for the longest label, so no name runs off the card.
  const ringFor = (useCodes: boolean) => {
    const longest = Math.max(0, ...arcs.filter((a) => a.depth === depth).map((a) => `${useCodes ? a.node.code ?? a.node.label : a.node.label} ${format(a.node.value)}`.length * 6.6));
    return Math.max(72, Math.min(narrow ? W * 0.36 : W * 0.34, 190, W / 2 - (narrow ? 22 : 36) - longest));
  };
  const useCodes = narrow || ringFor(false) < Math.min(190, W * 0.3) - 1;
  const R = ringFor(useCodes);
  const nameOf = (n: PaddedNode | ChartNode) => (useCodes ? n.code ?? n.label : n.label);
  const H = Math.round(R * 2 + (narrow ? 110 : 90));
  const cx = W / 2, cy = H / 2;
  const radii = ringRadii(depth);
  const limit = A0 + shownSweep * TAU;
  const leaves = arcs.filter((a) => a.depth === depth);

  // Whose family is lit: the focused node, its ancestors and its descendants (copies of a shallow leaf count as it).
  const focusArc = focus ? arcs.find((a) => a.id === focus || a.node.origin === focus) : undefined;
  const related = (a: RingArc) => Boolean(focusArc && (a.path.includes(focusArc.id) || focusArc.path.includes(a.id) || a.node.origin === focusArc.node.origin));

  // Leader labels: outer arcs wide enough (all of them when opened up), spread per side so none overlap.
  const minAngle = zoom > 0.5 ? 0 : 0.05;
  const labelled = leaves.filter((a) => a.a1 - a.a0 >= minAngle).map((a) => {
    const m = (a.a0 + a.a1) / 2;
    return { a, m, side: Math.cos(m) >= 0 ? 1 : -1, want: Math.sin(m) * (R + 22) };
  });
  const placed = new Map<string, number>();
  for (const side of [1, -1]) {
    const group = labelled.filter((l) => l.side === side);
    spreadLabels(group.map((l) => l.want), 19, -cy + 14, cy - 10).forEach((y, i) => placed.set(group[i].a.id, y));
  }

  const focusNode = focusArc?.node;
  const centreNow: RingCentre = focusNode
    ? { value: format(focusNode.value), label: <>{focusNode.label}{shareOf(focusNode) !== "–" ? `, ${shareOf(focusNode)}` : ""}</> }
    : zoom > 0.5 && openCentre
      ? openCentre
      : centre ?? { value: format(root.value), label: unitLabel };

  // The list: leaves grouped under their parent, with a heading where a parent has more than one.
  const parents = treeDepth(root) > 1 ? arcs.filter((a) => a.depth === depth - 1) : [];
  const listGroups = parents.length
    ? parents.map((p) => ({ head: p.node.children && p.node.children.length > 1 && !p.node.passThrough ? p.node : null, items: p.node.children ?? [] }))
    : [{ head: null, items: tree.children ?? [] }];
  const depthAlpha = (d: number) => (d === depth ? 100 : d === depth - 1 ? 62 : 40);

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)} data-chart-motion={motionState(seen, reduced)} ref={frameRef}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div aria-label="Ring scale" className="inline-flex rounded-[7px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-200)] p-0.5" role="group">
          {[{ on: false, text: trueLabel }, { on: true, text: openLabel }].map((b) => (
            <button
              aria-pressed={opened === b.on}
              className={cn(
                "rounded-[5px] px-2.5 py-1 text-[12px] font-medium outline-none transition-colors focus-visible:shadow-[var(--ds-focus-ring)]",
                opened === b.on ? "bg-[var(--ds-background-100)] text-[var(--ds-gray-1000)] shadow-sm" : "text-[var(--ds-gray-900)] hover:text-[var(--ds-gray-1000)]",
              )}
              key={b.text}
              onClick={() => setOpen(b.on)}
              type="button"
            >
              {b.text}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="text-[13px] text-[var(--ds-gray-900)]">
          {zoom > 0.5 ? (
            <>
              <b className="font-semibold text-[var(--ds-gray-1000)]">Opened up: these arcs are no longer to scale.</b> Switch back for true proportions.
            </>
          ) : (
            `Arcs to scale: each one is its share of all ${format(root.value)} ${unitLabel}.`
          )}
        </p>
      </div>
      <div className="grid items-center gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className={cn(styles.dial, "relative w-full")} data-dim={focusArc ? "" : undefined} ref={dialRef} style={{ minHeight: W ? H : 360 }}>
          {W > 0 ? (
            <svg
              aria-label={`${label}: ${leaves.map((a) => `${a.node.label} ${format(a.node.value)}`).join(", ")}.${zoom > 0.5 ? " Opened up, not to scale." : ""}`}
              className="block overflow-visible"
              height={H}
              role="img"
              viewBox={`${-cx} ${-cy} ${W} ${H}`}
              width={W}
            >
              {arcs.map((a) => {
                const [f0, f1] = radii[a.depth - 1];
                const d = arcPath(f0 * R, f1 * R, a.a0, a.a1, limit);
                return d ? (
                  <path
                    className={styles.arc}
                    d={d}
                    data-hot={related(a) ? "" : undefined}
                    key={a.id}
                    onPointerEnter={() => setFocus(a.node.origin)}
                    onPointerLeave={() => setFocus(null)}
                    style={{ fill: tint(a.node.color ?? NEUTRAL_FILL, a.node.color ? depthAlpha(a.depth) : depthAlpha(a.depth) * 0.6) }}
                  />
                ) : null;
              })}
              {shownSweep < 1 ? (
                <line
                  strokeLinecap="round"
                  strokeWidth={1.5}
                  style={{ opacity: 0.5 * (1 - shownSweep), stroke: "var(--ds-gray-1000)" }}
                  x1={0}
                  x2={(R + 8) * Math.cos(limit)}
                  y1={0}
                  y2={(R + 8) * Math.sin(limit)}
                />
              ) : null}
              {shownSweep > 0.98
                ? labelled.map(({ a, m, side }) => {
                    const y = placed.get(a.id) ?? 0, ex = Math.cos(m) * (R + 6), ey = Math.sin(m) * (R + 6), lx = side * (R + (useCodes ? 16 : 30));
                    return (
                      <g key={a.id}>
                        <path d={`M${ex},${ey} Q${Math.cos(m) * (R + 16)},${y} ${lx - side * 4},${y}`} fill="none" style={{ stroke: "var(--ds-gray-alpha-500)" }} />
                        <text fontSize={13} fontWeight={560} style={{ fill: "var(--ds-gray-1000)" }} textAnchor={side > 0 ? "start" : "end"} x={lx} y={y + 4.5}>
                          {nameOf(a.node)}
                          <tspan fontWeight={400} style={{ fill: "var(--ds-gray-900)" }}> {format(a.node.value)}</tspan>
                        </text>
                      </g>
                    );
                  })
                : null}
            </svg>
          ) : null}
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div style={{ maxWidth: Math.max(88, Math.round(R * 0.98)) }}>
              <b className="block font-bold leading-none tracking-[-0.03em] tabular-nums text-[var(--ds-gray-1000)]" style={{ fontSize: Math.round(Math.min(40, Math.max(20, R * 0.22))) }}>{centreNow.value}</b>
              <span className="mt-1.5 block text-[12px] leading-snug text-[var(--ds-gray-900)] sm:text-[13px]">{centreNow.label}</span>
            </div>
          </div>
        </div>
        <ul className="grid gap-0.5 text-[13px]">
          {listGroups.map((g, gi) => (
            <li key={g.head?.id ?? `g${gi}`}>
              {g.head ? (
                <p className="mt-2 px-2.5 pb-0.5 text-[12px] text-[var(--ds-gray-900)]">
                  {g.head.label} · <span className="tabular-nums">{format(g.head.value)}</span>
                </p>
              ) : null}
              <ul className="grid gap-0.5">
                {g.items.map((n) => {
                  const id = n.origin;
                  const own = arcs.find((a) => a.id === n.id);
                  const hot = own ? related(own) : false;
                  return (
                    <li
                      className={cn(
                        "grid cursor-default grid-cols-[12px_minmax(0,1fr)_auto_4.2em] items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[var(--ds-gray-900)] outline-none focus-visible:shadow-[var(--ds-focus-ring)] max-sm:px-1",
                        hot && "bg-[var(--ds-gray-alpha-100)] text-[var(--ds-gray-1000)]",
                      )}
                      key={n.id}
                      onBlur={() => setFocus(null)}
                      onFocus={() => setFocus(id)}
                      onPointerEnter={() => setFocus(id)}
                      onPointerLeave={() => setFocus(null)}
                      tabIndex={0}
                    >
                      <ChartDot color={n.color} />
                      <span className="min-w-0">
                        {n.label}
                        {n.code ? <span className="ml-1 text-[12px] text-[var(--ds-gray-900)]">{n.code}</span> : null}
                      </span>
                      <b className="text-right font-semibold tabular-nums text-[var(--ds-gray-1000)]">{format(n.value)}</b>
                      <i className="text-right text-[12px] not-italic tabular-nums text-[var(--ds-gray-900)]">{shareOf(n)}</i>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </div>
      <ChartFoot note={note}>
        <NumbersTable
          caption={label}
          columns={["Part", unitLabel[0].toUpperCase() + unitLabel.slice(1), "Share"]}
          rows={[...leaves.map((a) => [a.node.label, format(a.node.value), shareOf(a.node)]), ["All", format(root.value), formatShare(root.value, root.value)]]}
        />
      </ChartFoot>
    </div>
  );
}

