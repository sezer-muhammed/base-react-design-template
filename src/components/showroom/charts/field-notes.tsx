"use client";

import { FieldNotes, FieldNotesCurve, type FieldNotesPart } from "@/components/ui/charts/field-notes";
import { formatCount } from "@/lib/chart-scales";
import {
  birdAssessed,
  birdListHref,
  birdLost,
  birdMassBins,
  birdMassMarks,
  birdStatuses as b,
  birdThreatened,
  birdTotal,
  birdUnassessed,
  formatGrams,
  formatKb,
  projectAtRisk,
  projectSizeBins,
  projectSizeMarks,
  projectStatuses as p,
  projectStopped,
  projectTriaged,
  projectUntriaged,
} from "@/data/showroom-chart-samples";
import { ChartDemo, DatasetSwitch, useChartDataset } from "./chart-demo";

const status = (s: { key: string; label: string; code: string; count: number; color: string }, link = true): FieldNotesPart => ({
  id: s.code,
  label: s.label,
  value: s.count,
  color: s.color,
  code: s.code,
  href: link ? birdListHref("iucn_status", s.key) : undefined,
});

const birdParts: FieldNotesPart[] = [
  status(b.LC),
  status(b.NT),
  { id: "threatened", label: "Threatened", value: birdThreatened, color: b.EN.color },
  { id: "lost", label: "Gone or maybe gone", value: birdLost, color: b.EX.color },
  status(b.DD),
];

const projectParts: FieldNotesPart[] = [
  { id: "shipped", label: p.shipped.label, value: p.shipped.count, color: p.shipped.color },
  { id: "review", label: p.review.label, value: p.review.count, color: p.review.color },
  { id: "risk", label: "At risk", value: projectAtRisk, color: p.blocked.color },
  { id: "stopped", label: "Stopped", value: projectStopped, color: p.abandoned.color },
];

const birdsWithMass = birdMassBins.reduce((s, bin) => s + bin.count, 0);

export function FieldNotesShowcase() {
  const [dataset, setDataset] = useChartDataset();
  const birds = dataset === "birds";
  return (
    <div className="grid gap-4">
      <DatasetSwitch onChange={setDataset} value={dataset} />
      {birds ? (
        <ChartDemo id="chart-field-notes" description="One bar for every assessed species. The threatened slice is circled and opened up below; the extinct ones get a note of their own." title="How safe they are">
          <FieldNotes
            aside={{
              partId: "lost",
              title: "Gone or maybe gone",
              items: [b.EX, b.PE, b.EW, b.PEW].map((s) => ({ label: s.label, value: s.count, href: birdListHref("iucn_status", s.key) })),
            }}
            caption={`All ${formatCount(birdAssessed)} assessed species`}
            focus={{ partId: "threatened", parts: [status(b.VU), status(b.EN), status(b.CR)] }}
            label="Assessed bird species by IUCN status"
            lede={<>{formatCount(birdThreatened)} of {formatCount(birdAssessed)} assessed species are threatened. <span>{formatCount(birdLost)} more are gone or may be.</span></>}
            notes={[`Not in the bar: ${formatCount(birdUnassessed)} species with no assessment yet.`]}
            parts={birdParts}
            shareLabel="of assessed"
          />
        </ChartDemo>
      ) : (
        <ChartDemo id="chart-field-notes" description="Every triaged project in one bar. The ones at risk are circled and opened up below; the stopped ones get a note." title="How the projects are doing">
          <FieldNotes
            aside={{ partId: "stopped", title: "Stopped", items: [p.abandoned, p.paused].map((s) => ({ label: s.label, value: s.count })) }}
            caption={`All ${formatCount(projectTriaged)} triaged projects`}
            focus={{ partId: "risk", parts: [p.slipping, p.blocked, p.stalled].map((s) => ({ id: s.key, label: s.label, value: s.count, color: s.color, code: s.code })) }}
            label="Triaged projects by status"
            lede={<>{formatCount(projectAtRisk)} of {formatCount(projectTriaged)} triaged projects are at risk. <span>{formatCount(projectStopped)} more have stopped.</span></>}
            notes={[`Not in the bar: ${formatCount(projectUntriaged)} projects nobody has triaged yet.`]}
            parts={projectParts}
            shareLabel="of triaged"
          />
        </ChartDemo>
      )}
      {birds ? (
        <ChartDemo id="chart-field-notes-curve" description="Every species with a known mass, on a log scale. The busy middle is shaded and a few birds people know are circled." title="How heavy they are">
          <FieldNotesCurve
            band={{ from: 8, to: 64, label: (n, share) => `${formatCount(n)} species, ${share}, weigh 8 to 64 g` }}
            bins={birdMassBins}
            format={formatGrams}
            label="Bird species by average body mass"
            lede={<>From a 2.1 g woodstar to a 114.5 kg ostrich. <span>More than half weigh between 8 and 64 g.</span></>}
            marks={birdMassMarks}
            note={`n = ${formatCount(birdsWithMass)} of ${formatCount(birdTotal)} species with a mass · field: mass_g_avg · log scale, each tick ten times the one before`}
          />
        </ChartDemo>
      ) : (
        <ChartDemo id="chart-field-notes-curve" description="Every project's bundle size, on a log scale, with the middle shaded and a few named projects circled." title="How big the bundles are">
          <FieldNotesCurve
            band={{ from: 64, to: 1024, label: (n, share) => `${formatCount(n)} projects, ${share}, ship 64 kB to 1 MB` }}
            bins={projectSizeBins}
            color="var(--ds-teal-700)"
            format={formatKb}
            label="Projects by bundle size"
            lede={<>From a few kilobytes to tens of megabytes. <span>Most ship under a megabyte.</span></>}
            marks={projectSizeMarks}
          />
        </ChartDemo>
      )}
    </div>
  );
}
