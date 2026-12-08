"use client";

import { FieldNotes, FieldNotesCurve } from "@/components/ui/charts/field-notes";
import { FlockShare } from "@/components/ui/charts/flock-share";
import { FlowRiver } from "@/components/ui/charts/flow-river";
import { LogSteps } from "@/components/ui/charts/log-steps";
import { MediaGroups } from "@/components/ui/charts/media-groups";
import { RingClock } from "@/components/ui/charts/ring-clock";
import { SentenceStat } from "@/components/ui/charts/sentence-stat";
import { SoftTreemap } from "@/components/ui/charts/soft-treemap";
import { TileWaffle } from "@/components/ui/charts/tile-waffle";
import { VesselFill } from "@/components/ui/charts/vessel-fill";
import type { ChartNode } from "@/lib/flow-layout";
import { projectSizeBins, projectSizeMarks, formatKb } from "@/data/showroom-chart-samples";

/**
 * Small live previews of the story charts for the component reference, on one invented dataset: 1,000 support
 * tickets. Loaded only when a chart's row is opened.
 */

const c = { done: "var(--ds-green-700)", wait: "var(--ds-blue-700)", late: "var(--ds-amber-700)", stuck: "var(--ds-orange-700)", lost: "var(--ds-red-700)" };
const tickets = [
  { label: "Solved", value: 712, color: c.done, code: "SO" },
  { label: "Waiting on customer", value: 148, color: c.wait, code: "WC" },
  { label: "Late", value: 84, color: c.late, code: "LA", emphasis: true },
  { label: "Stuck", value: 41, color: c.stuck, code: "ST", emphasis: true },
  { label: "Lost", value: 15, color: c.lost, code: "LO", emphasis: true },
];
const tree: ChartNode = {
  id: "all", label: "All tickets", value: 1000, children: [
    { id: "closed", label: "Closed", value: 727, color: c.done, children: [{ id: "solved", label: "Solved", value: 712, color: c.done }, { id: "lost", label: "Lost", value: 15, color: c.lost }] },
    { id: "open", label: "Open", value: 273, color: c.late, children: [{ id: "waiting", label: "Waiting", value: 148, color: c.wait }, { id: "late", label: "Late", value: 84, color: c.late }, { id: "stuck", label: "Stuck", value: 41, color: c.stuck }] },
  ],
};

export type StoryChartPreviewKind =
  | "chart-sentence"
  | "chart-waffle"
  | "chart-vessel"
  | "chart-treemap"
  | "chart-river"
  | "chart-rings"
  | "chart-flock"
  | "chart-steps"
  | "chart-media"
  | "chart-notes";

export function StoryChartPreview({ kind }: { kind: StoryChartPreviewKind }) {
  switch (kind) {
    case "chart-sentence":
      return <SentenceStat label="Tickets by state" lede="Of the 1,000 tickets this month." segments={tickets.map((t) => (t.emphasis ? t : { ...t, color: undefined }))} sentence="tickets are late, stuck or lost." value={140} />;
    case "chart-waffle":
      return <TileWaffle groups={tickets} label="Tickets by state" unitLabel="tickets" />;
    case "chart-vessel":
      return <VesselFill label="Late, stuck or lost tickets" layers={tickets.slice(2).reverse()} total={1000} />;
    case "chart-treemap":
      return <SoftTreemap items={tickets} label="Tickets by state" unitLabel="tickets" />;
    case "chart-river":
      return <FlowRiver label="Tickets by state" root={tree} unitLabel="tickets" />;
    case "chart-rings":
      return <RingClock label="Tickets by state" openIds={["lost", "stuck", "late"]} root={tree} unitLabel="tickets" />;
    case "chart-flock":
      return <FlockShare glyph="dot" groups={tickets.map((t) => ({ ...t, kind: t.emphasis ? "colour" : "plain" }))} label="Tickets by state" perMark={5} unitLabel="tickets" />;
    case "chart-steps":
      return <LogSteps label="Tickets that reach each step" steps={[{ label: "Opened", value: 1000 }, { label: "Answered", value: 860 }, { label: "Escalated", value: 125 }, { label: "Reopened", value: 18 }]} unitLabel="tickets" />;
    case "chart-media":
      return (
        <MediaGroups
          groups={[
            { key: "stuck", label: "Stuck", code: "ST", color: c.stuck, count: 41, items: [{ title: "Refund loop", subtitle: "Billing" }, { title: "SSO timeout", subtitle: "Accounts" }] },
            { key: "lost", label: "Lost", code: "LO", color: c.lost, count: 15, items: [{ title: "Export never sent", subtitle: "Data" }] },
          ]}
          id="preview-media"
          label="Stuck and lost tickets"
          unitLabel="tickets"
        />
      );
    case "chart-notes":
      return (
        <div className="grid gap-6">
          <FieldNotes
            focus={{ partId: "open", parts: tickets.slice(1, 4).map((t) => ({ id: t.code, label: t.label, value: t.value, color: t.color, code: t.code })) }}
            label="Tickets by state"
            parts={[
              { id: "solved", label: "Solved", value: 712, color: c.done },
              { id: "open", label: "Open", value: 273, color: c.late },
              { id: "lost", label: "Lost", value: 15, color: c.lost },
            ]}
          />
          <FieldNotesCurve bins={projectSizeBins} format={formatKb} label="Projects by bundle size" marks={projectSizeMarks.slice(0, 2)} />
        </div>
      );
  }
}
