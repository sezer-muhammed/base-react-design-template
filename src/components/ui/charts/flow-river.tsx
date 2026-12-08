"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { flowLayout, type ChartNode, type FlowNodeBox } from "@/lib/flow-layout";
import { ChartFoot, NEUTRAL_FILL, NumbersTable, formatCount, formatShare, motionState, useFirstView, useReducedMotion, useWidth } from "./chart-kit";
import styles from "./part-charts.module.css";

/**
 * FlowRiver: a whole that branches, left to right, into groups and then kinds, each band as thick as its count
 * (a sankey of a tree). It draws itself in from the left on first view. Point at, or tab to, a name on the
 * right and its whole path through the river lights up while the rest steps back. A leaf that stops early
 * runs on as a straight band to the last column.
 */

const ease = (k: number) => 1 - (1 - k) ** 3;

export function FlowRiver({
  className,
  columns,
  format = formatCount,
  label,
  minBand = 2,
  note,
  root,
  unitLabel = "items",
}: {
  className?: string;
  /** Heads over the columns, root first: ["All species", "Assessed?", "Group", "Status"]. */
  columns?: readonly string[];
  format?: (value: number) => string;
  /** What flows, for screen readers and the table: "Species by IUCN status". */
  label: string;
  /** Thinnest band in px; thinner ones are drawn this thick and the note says so. */
  minBand?: number;
  note?: ReactNode;
  /** The whole, as a tree; a parent's value is the sum of its children's. */
  root: ChartNode;
  unitLabel?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const [frameRef, seen] = useFirstView<HTMLDivElement>(0.25);
  const [boxRef, W] = useWidth<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [reveal, setReveal] = useState(0);
  const [settled, setSettled] = useState(false);
  const [hot, setHot] = useState<FlowNodeBox | null>(null);

  // Draw in from the left, once.
  useEffect(() => {
    if (!seen || settled || reduced) return;
    let raf = 0;
    const t0 = performance.now(), dur = 2200;
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      setReveal(ease(k));
      if (k < 1) raf = requestAnimationFrame(step);
      else setSettled(true);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, reduced, settled]);

  const narrow = W > 0 && W < 620;
  const labW = narrow ? 128 : 230, nodeW = narrow ? 8 : 12;
  const scale = (narrow ? 300 : 380) / Math.max(1, root.value);
  const layout = flowLayout(root, { scale, minBand, leafGap: 4, labelSlot: narrow ? 36 : 24, top: 26 });
  const D = layout.depth;
  const lastX = Math.max(0, W - labW - nodeW);
  const xs = Array.from({ length: D + 1 }, (_, d) => (D ? (d / D) * lastX : 0));
  const svgH = Math.ceil(layout.height + 8);
  const leaves = layout.columns[D];
  const clamped = layout.bands.some((b) => b.target.node.value * scale < minBand);
  const shown = reduced || settled ? 1 : reveal;

  const ribbon = (y0: number, y1: number, t: number, d: number) => {
    const a = xs[d] + nodeW, z = xs[d + 1], m = (a + z) / 2;
    return `M${a},${y0} C${m},${y0} ${m},${y1} ${z},${y1} L${z},${y1 + t} C${m},${y1 + t} ${m},${y0 + t} ${a},${y0 + t} Z`;
  };
  const wrap = (text: string) => {
    if (!narrow || text.length <= 15) return [text];
    const cut = text.lastIndexOf(" ", Math.ceil(text.length / 2) + 2);
    return cut > 0 ? [text.slice(0, cut), text.slice(cut + 1)] : [text];
  };
  const fill = (box: FlowNodeBox) => box.node.color ?? NEUTRAL_FILL;
  const originals = leaves.map((l) => l.node);

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)} data-chart-motion={motionState(seen, reduced)} ref={frameRef}>
      <div className={cn(styles.river, "w-full")} data-dim={hot ? "" : undefined} ref={boxRef} style={{ minHeight: W ? undefined : 420 }}>
        {W > 0 ? (
          <svg
            aria-label={`${label}: ${originals.map((n) => `${n.label} ${format(n.value)}`).join(", ")}, of ${format(root.value)} ${unitLabel}.`}
            className="block overflow-visible"
            height={svgH}
            role="img"
            viewBox={`0 0 ${W} ${svgH}`}
            width={W}
          >
            <defs>
              {layout.bands.map((b, i) => (
                <linearGradient id={`${uid}-g${i}`} key={i} x1="0" x2="1">
                  <stop offset="0" style={{ stopColor: fill(b.source), stopOpacity: 0.5 }} />
                  <stop offset="1" style={{ stopColor: fill(b.target), stopOpacity: 0.62 }} />
                </linearGradient>
              ))}
              <clipPath id={`${uid}-reveal`}>
                <rect height={svgH} width={W * shown} x="0" y="0" />
              </clipPath>
            </defs>
            {columns?.slice(0, D + 1).map((head, i) => {
              // A head wider than its column keeps its first word: "All species" becomes "All" on a phone.
              const room = i < D ? xs[i + 1] - xs[i] - 8 : labW;
              const text = head.length * 6.4 > room ? head.split(" ")[0] : head;
              return <text fontSize={12} key={head} style={{ fill: "var(--ds-gray-900)" }} x={xs[i]} y={12}>{text}</text>;
            })}
            <g clipPath={`url(#${uid}-reveal)`}>
              {layout.bands.map((b, i) => (
                <path
                  className={styles.band}
                  d={ribbon(b.y0, b.y1, b.thickness, b.depth)}
                  data-hot={hot?.path.includes(b.target.id) ? "" : undefined}
                  fill={`url(#${uid}-g${i})`}
                  key={i}
                />
              ))}
              {layout.columns.map((col, d) =>
                col.map((box) => (
                  <rect height={box.h} key={box.id} rx={Math.min(3, box.h / 2)} style={{ fill: fill(box) }} width={nodeW} x={xs[d]} y={box.y} />
                )),
              )}
              {narrow ? (
                <text fontSize={12} style={{ fill: "var(--ds-gray-900)" }} x={nodeW + 6} y={layout.columns[0][0].y + 16}>{format(root.value)}</text>
              ) : (
                <>
                  <text fontSize={13} style={{ fill: "var(--ds-gray-900)" }} x={nodeW + 8} y={layout.columns[0][0].y + 16}>{format(root.value)}</text>
                  {D > 1 &&
                    layout.columns[1].map((box) => (
                      <text fontSize={13} fontWeight={600} key={box.id} style={{ fill: "var(--ds-gray-1000)" }} x={xs[1]} y={box.y - 7}>
                        {box.node.label}
                        <tspan fontWeight={400} style={{ fill: "var(--ds-gray-900)" }}> {format(box.node.value)}</tspan>
                      </text>
                    ))}
                </>
              )}
            </g>
            {leaves.map((box, i) => {
              const lines = wrap(box.node.label), lh = 15, x = xs[D] + nodeW + 10;
              const y = box.y + box.h / 2 + 4.5 - ((lines.length - 1) * lh) / 2;
              const text = (
                <text fontSize={narrow ? 13 : 14} fontWeight={560} style={{ fill: "var(--ds-gray-1000)" }} x={x} y={y}>
                  {lines.map((line, j) => (
                    <tspan dy={j ? lh : 0} key={j} x={x}>
                      {line}
                      {j === lines.length - 1 ? (
                        <tspan fontWeight={400} style={{ fill: "var(--ds-gray-900)" }}> {format(box.node.value)}</tspan>
                      ) : null}
                    </tspan>
                  ))}
                </text>
              );
              const on = () => setHot(box);
              const off = () => setHot((h) => (h === box ? null : h));
              return (
                <g
                  className={styles.leafLabel}
                  data-fade=""
                  data-hot={hot === box ? "" : undefined}
                  key={box.id}
                  onBlur={off}
                  onFocus={on}
                  onPointerEnter={on}
                  onPointerLeave={off}
                  style={{ "--d": settled ? "0ms" : `${900 + i * 70}ms`, transition: settled ? "opacity 0.35s ease" : undefined } as CSSProperties}
                  tabIndex={box.node.href ? undefined : 0}
                >
                  {/* A wide, invisible target so the pointer finds short names too. */}
                  <rect fill="transparent" height={Math.max(box.h, lines.length * lh + 6)} width={labW + nodeW} x={xs[D]} y={box.y + box.h / 2 - Math.max(box.h, lines.length * lh + 6) / 2} />
                  {box.node.href ? <a href={box.node.href}>{text}</a> : text}
                </g>
              );
            })}
          </svg>
        ) : null}
      </div>
      <ChartFoot note={<>{note}{note && clamped ? " " : null}{clamped ? `Bands thinner than ${minBand} px are drawn at ${minBand} px so they stay visible.` : null}</>}>
        <NumbersTable
          caption={label}
          columns={["Part", unitLabel[0].toUpperCase() + unitLabel.slice(1), "Share"]}
          rows={[...originals.map((n) => [n.label, format(n.value), formatShare(n.value, root.value)]), ["All", format(root.value), "100%"]]}
        />
      </ChartFoot>
    </div>
  );
}
