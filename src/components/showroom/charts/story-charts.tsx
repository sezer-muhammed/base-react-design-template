"use client";

import type { ReactNode } from "react";
import type { ChartTable } from "@/components/ui/charts/chart-kit";
import { SentenceCards, SentenceStat, type SentenceCard, type SentenceSegment } from "@/components/ui/charts/sentence-stat";
import { ShareWaffle, TileWaffle, type WaffleGroup } from "@/components/ui/charts/tile-waffle";
import { VesselFill, VesselShelf, type VesselLayer, type VesselMark, type VesselShelfItem } from "@/components/ui/charts/vessel-fill";
import { allocateTotal, formatCount, formatShare } from "@/lib/chart-scales";
import {
  birdAssessed,
  birdExceptions,
  birdListHref,
  birdLost,
  birdStatuses as b,
  birdThreatened,
  birdTotal,
  birdUnassessed,
  projectAtRisk,
  projectExceptions,
  projectStatuses as p,
  projectStopped,
  projectTotal,
  projectTriaged,
  projectUntriaged,
  type ChartDataset,
} from "@/data/showroom-chart-samples";
import { ChartDemo, DatasetSwitch, useChartDataset } from "./chart-demo";

/**
 * Sentences, tiles and vessels: SentenceStat + SentenceCards, TileWaffle + ShareWaffle, VesselFill +
 * VesselShelf, each shown with the birds (real numbers) or an invented project portfolio.
 */

const n = formatCount;

type StoryData = {
  sentence: {
    title: string;
    kicker: string;
    kickerColor: string;
    value: number;
    sentence: ReactNode;
    lede: ReactNode;
    label: string;
    segments: SentenceSegment[];
    bracketLabel: string;
    startLabel: string;
    endLabel: string;
    note: string;
    table: ChartTable;
  };
  cards: { items: SentenceCard[]; total: number };
  waffle: { title: string; heading: string; lede: ReactNode; label: string; groups: WaffleGroup[]; unit: string; note: string };
  shares: { title: string; total: number; items: { value: number; text: string; color: string; href?: string; note: string }[] };
  vessel: { title: string; heading: string; lede: ReactNode; label: string; layers: VesselLayer[]; mark: VesselMark; fillLabel: string; total: number; note: string };
  shelf: { title: string; total: number; unit: string; items: VesselShelfItem[] };
};

const statusHref = (key: string) => birdListHref("iucn_status", key);

/** How many of 100 tiles the emphasised groups get, rounded the way TileWaffle rounds. */
const emphasisTiles = (groups: readonly WaffleGroup[]) => {
  const tiles = allocateTotal(groups.map((g) => g.value), 100);
  return groups.reduce((sum, g, i) => sum + (g.emphasis ? tiles[i] : 0), 0);
};

const birdWaffle: WaffleGroup[] = [
  { label: b.LC.label, value: b.LC.count, color: b.LC.color, code: b.LC.code },
  { label: b.NT.label, value: b.NT.count, color: b.NT.color, code: b.NT.code },
  { label: b.VU.label, value: b.VU.count, color: b.VU.color, code: b.VU.code, emphasis: true, section: "Threatened" },
  { label: b.EN.label, value: b.EN.count, color: b.EN.color, code: b.EN.code, emphasis: true, section: "Threatened" },
  { label: b.CR.label, value: b.CR.count, color: b.CR.color, code: b.CR.code, emphasis: true, section: "Threatened" },
  { label: "Extinct or possibly extinct", value: birdLost, color: b.EX.color, code: "EX", section: "Gone, or possibly gone" },
  { label: b.DD.label, value: b.DD.count, color: b.DD.color, code: b.DD.code, section: "Too little known" },
];

const projectWaffle: WaffleGroup[] = [
  { label: p.shipped.label, value: p.shipped.count, color: p.shipped.color, code: p.shipped.code },
  { label: p.review.label, value: p.review.count, color: p.review.color, code: p.review.code },
  { label: p.slipping.label, value: p.slipping.count, color: p.slipping.color, code: p.slipping.code, emphasis: true, section: "At risk" },
  { label: p.blocked.label, value: p.blocked.count, color: p.blocked.color, code: p.blocked.code, emphasis: true, section: "At risk" },
  { label: p.stalled.label, value: p.stalled.count, color: p.stalled.color, code: p.stalled.code, emphasis: true, section: "At risk" },
  { label: p.abandoned.label, value: p.abandoned.count, color: p.abandoned.color, code: p.abandoned.code, section: "Stopped" },
  { label: p.paused.label, value: p.paused.count, color: p.paused.color, code: p.paused.code, section: "Stopped" },
];

const birds: StoryData = {
  sentence: {
    title: "One number, said as a sentence",
    kicker: "How safe every species is, by IUCN status",
    kickerColor: b.CR.color,
    value: birdThreatened,
    sentence: "bird species are threatened with extinction.",
    lede: (
      <>
        That is <b>{formatShare(birdThreatened, birdAssessed, 1)}</b> of the {n(birdAssessed)} species with an IUCN assessment, a little more than one in nine.
        Another {n(b.NT.count)} are close behind as Near Threatened.
      </>
    ),
    label: "Assessed species by IUCN status, threatened first",
    segments: [
      { label: b.CR.label, value: b.CR.count, color: b.CR.color, emphasis: true },
      { label: b.EN.label, value: b.EN.count, color: b.EN.color, emphasis: true },
      { label: b.VU.label, value: b.VU.count, color: b.VU.color, emphasis: true },
      { label: b.NT.label, value: b.NT.count },
      { label: b.LC.label, value: b.LC.count },
      { label: b.DD.label, value: b.DD.count },
      { label: "Extinct or possibly extinct", value: birdLost, color: b.EX.color },
    ],
    bracketLabel: "threatened",
    startLabel: "Threatened first",
    endLabel: `${n(birdAssessed)} assessed species`,
    note: `n = ${n(birdTotal)} species, ${n(birdAssessed)} assessed, ${n(birdUnassessed)} not yet · field: iucn_status · BIRDBASE`,
    table: {
      caption: "Species by IUCN status",
      columns: ["Status", "Species", "Of assessed", "Of all"],
      rows: [
        ...Object.values(b).map((s) => [`${s.label} (${s.code})`, n(s.count), formatShare(s.count, birdAssessed), formatShare(s.count, birdTotal)]),
        ["Not assessed", n(birdUnassessed), "–", formatShare(birdUnassessed, birdTotal)],
        ["All species", n(birdTotal), "", "100%"],
      ],
    },
  },
  cards: {
    total: birdTotal,
    items: [
      { value: b.EX.count, text: "species are already extinct.", sub: `And ${n(birdLost - b.EX.count)} more are extinct in the wild or possibly extinct.`, href: statusHref(b.EX.key), color: b.EX.color, note: "iucn_status" },
      { value: birdExceptions.islandEndemic, text: "live on a single island group.", color: "var(--ds-teal-700)", note: "island_endemic" },
      { value: birdExceptions.rangeRestricted, text: "have a very small range.", color: "var(--ds-amber-700)", note: "range_restricted" },
      { value: birdExceptions.flightless, text: "cannot fly at all.", sub: `${n(birdExceptions.partlyFlightless)} more fly only partly.`, href: birdListHref("flight_status", "Flightless"), color: "var(--ds-purple-700)", note: "flight_status" },
    ],
  },
  waffle: {
    title: "A hundred tiles, each one per cent",
    heading: "How safe every species is, by IUCN status",
    lede: (
      <>
        <b>{emphasisTiles(birdWaffle)} tiles</b> are threatened: {n(birdThreatened)} species, {formatShare(birdThreatened, birdAssessed, 1)} of the assessed.
      </>
    ),
    label: "Assessed species by IUCN status",
    unit: "assessed species",
    groups: birdWaffle,
    note: `${n(birdUnassessed)} species have no assessment yet and sit outside the grid. n = ${n(birdAssessed)} assessed of ${n(birdTotal)} · field: iucn_status · BIRDBASE`,
  },
  shares: {
    title: "The exceptions, one tile per cent of all species",
    total: birdTotal,
    items: [
      { value: birdExceptions.islandEndemic, text: "live on a single island group", color: "var(--ds-teal-700)", note: "island_endemic" },
      { value: birdExceptions.rangeRestricted, text: "have a very small range", color: "var(--ds-amber-700)", note: "range_restricted" },
      { value: birdExceptions.flightless, text: "cannot fly", color: "var(--ds-purple-700)", href: birdListHref("flight_status", "Flightless"), note: "flight_status" },
    ],
  },
  vessel: {
    title: "A glass filled to the share",
    heading: "How much of the assessed bird world is threatened, by IUCN status",
    lede: (
      <>
        <b>{n(birdThreatened)}</b> of the {n(birdAssessed)} species with an IUCN assessment are Vulnerable, Endangered or Critically Endangered. Add the{" "}
        {n(b.NT.count)} Near Threatened species and the level would reach {formatShare(birdThreatened + b.NT.count, birdAssessed, 1)}.
      </>
    ),
    label: "Threatened share of assessed species",
    layers: [
      { label: b.CR.label, code: b.CR.code, value: b.CR.count, color: b.CR.color },
      { label: b.EN.label, code: b.EN.code, value: b.EN.count, color: b.EN.color },
      { label: b.VU.label, code: b.VU.code, value: b.VU.count, color: b.VU.color },
    ],
    mark: { value: birdThreatened + b.NT.count, label: "With Near Threatened", shortLabel: "+ NT" },
    fillLabel: "threatened",
    total: birdAssessed,
    note: `n = ${n(birdAssessed)} assessed of ${n(birdTotal)} species · field: iucn_status · BIRDBASE`,
  },
  shelf: {
    title: "The exceptions, each glass is every species",
    total: birdTotal,
    unit: "species",
    items: [
      { value: birdExceptions.islandEndemic, text: "live on a single island group", color: "var(--ds-teal-700)", note: "island_endemic" },
      { value: birdExceptions.rangeRestricted, text: "have a very small range", color: "var(--ds-amber-700)", note: "range_restricted" },
      { value: b.EX.count, text: "are already extinct", color: b.EX.color, href: statusHref(b.EX.key), note: "iucn_status" },
      { value: birdExceptions.flightless, text: "cannot fly", color: "var(--ds-purple-700)", href: birdListHref("flight_status", "Flightless"), note: "flight_status" },
    ],
  },
};

const projects: StoryData = {
  sentence: {
    title: "One number, said as a sentence",
    kicker: "How healthy every project is, by status",
    kickerColor: p.stalled.color,
    value: projectAtRisk,
    sentence: "projects are at risk of missing their goal.",
    lede: (
      <>
        That is <b>{formatShare(projectAtRisk, projectTriaged, 1)}</b> of the {n(projectTriaged)} triaged projects, about one in eight. Another{" "}
        {n(p.review.count)} are waiting in review.
      </>
    ),
    label: "Triaged projects by status, at risk first",
    segments: [
      { label: p.stalled.label, value: p.stalled.count, color: p.stalled.color, emphasis: true },
      { label: p.blocked.label, value: p.blocked.count, color: p.blocked.color, emphasis: true },
      { label: p.slipping.label, value: p.slipping.count, color: p.slipping.color, emphasis: true },
      { label: p.review.label, value: p.review.count },
      { label: p.shipped.label, value: p.shipped.count },
      { label: "Abandoned or paused", value: projectStopped, color: p.abandoned.color },
    ],
    bracketLabel: "at risk",
    startLabel: "At risk first",
    endLabel: `${n(projectTriaged)} triaged projects`,
    note: `n = ${n(projectTotal)} projects, ${n(projectTriaged)} triaged, ${n(projectUntriaged)} not yet · sample data`,
    table: {
      caption: "Projects by status",
      columns: ["Status", "Projects", "Of triaged", "Of all"],
      rows: [
        ...Object.values(p).map((s) => [s.label, n(s.count), formatShare(s.count, projectTriaged), formatShare(s.count, projectTotal)]),
        ["Not triaged", n(projectUntriaged), "–", formatShare(projectUntriaged, projectTotal)],
        ["All projects", n(projectTotal), "", "100%"],
      ],
    },
  },
  cards: {
    total: projectTotal,
    items: [
      { value: projectExceptions.missedFirstDeadline, text: "projects missed their first deadline.", color: "var(--ds-amber-700)" },
      { value: projectExceptions.noOwner, text: "have no owner.", sub: "Nobody is on call for them.", color: "var(--ds-red-700)" },
      { value: projectExceptions.legacyStack, text: "still run on the legacy stack.", color: "var(--ds-teal-700)" },
      { value: projectExceptions.abandoned, text: "were abandoned.", sub: `${n(p.paused.count)} more are paused.`, color: p.abandoned.color },
    ],
  },
  waffle: {
    title: "A hundred tiles, each one per cent",
    heading: "How healthy every project is, by status",
    lede: (
      <>
        <b>{emphasisTiles(projectWaffle)} tiles</b> are at risk: {n(projectAtRisk)} projects, {formatShare(projectAtRisk, projectTriaged, 1)} of the triaged.
      </>
    ),
    label: "Triaged projects by status",
    unit: "triaged projects",
    groups: projectWaffle,
    note: `${n(projectUntriaged)} projects are not triaged yet and sit outside the grid. Sample data.`,
  },
  shares: {
    title: "The exceptions, one tile per cent of all projects",
    total: projectTotal,
    items: [
      { value: projectExceptions.missedFirstDeadline, text: "missed their first deadline", color: "var(--ds-amber-700)", note: "deadlines" },
      { value: projectExceptions.noOwner, text: "have no owner", color: "var(--ds-red-700)", note: "owners" },
      { value: projectExceptions.legacyStack, text: "run on the legacy stack", color: "var(--ds-teal-700)", note: "stack" },
    ],
  },
  vessel: {
    title: "A glass filled to the share",
    heading: "How much of the portfolio is at risk, by status",
    lede: (
      <>
        <b>{n(projectAtRisk)}</b> of the {n(projectTriaged)} triaged projects are slipping, blocked or stalled. Add the {n(projectStopped)} abandoned or paused
        ones and the level would reach {formatShare(projectAtRisk + projectStopped, projectTriaged, 1)}.
      </>
    ),
    label: "At-risk share of triaged projects",
    layers: [
      { label: p.stalled.label, code: p.stalled.code, value: p.stalled.count, color: p.stalled.color },
      { label: p.blocked.label, code: p.blocked.code, value: p.blocked.count, color: p.blocked.color },
      { label: p.slipping.label, code: p.slipping.code, value: p.slipping.count, color: p.slipping.color },
    ],
    mark: { value: projectAtRisk + projectStopped, label: "With stopped projects", shortLabel: "+ stopped" },
    fillLabel: "at risk",
    total: projectTriaged,
    note: `n = ${n(projectTriaged)} triaged of ${n(projectTotal)} projects · sample data`,
  },
  shelf: {
    title: "The exceptions, each glass is every project",
    total: projectTotal,
    unit: "projects",
    items: [
      { value: projectExceptions.missedFirstDeadline, text: "missed their first deadline", color: "var(--ds-amber-700)" },
      { value: projectExceptions.noOwner, text: "have no owner", color: "var(--ds-red-700)" },
      { value: projectExceptions.legacyStack, text: "run on the legacy stack", color: "var(--ds-teal-700)" },
      { value: projectExceptions.abandoned, text: "were abandoned", color: p.abandoned.color },
    ],
  },
};

const stories: Record<ChartDataset, StoryData> = { birds, projects };

export function StoryChartsShowcase() {
  const [dataset, setDataset] = useChartDataset();
  const d = stories[dataset];
  return (
    <div className="grid gap-4">
      <DatasetSwitch onChange={setDataset} value={dataset} />

      <ChartDemo id="chart-sentence-stat"
        description="SentenceStat puts the number in a sentence, with a hairline bar and a legend underneath. SentenceCards add a few short sentences, each starting with its number."
        title={d.sentence.title}
      >
        <div className="grid gap-8" key={dataset}>
          <SentenceStat
            bracketLabel={d.sentence.bracketLabel}
            endLabel={d.sentence.endLabel}
            kicker={d.sentence.kicker}
            kickerColor={d.sentence.kickerColor}
            label={d.sentence.label}
            lede={d.sentence.lede}
            note={d.sentence.note}
            segments={d.sentence.segments}
            sentence={d.sentence.sentence}
            startLabel={d.sentence.startLabel}
            table={d.sentence.table}
            value={d.sentence.value}
          />
          <SentenceCards items={d.cards.items} total={d.cards.total} />
        </div>
      </ChartDemo>

      <ChartDemo id="chart-tile-waffle"
        description="TileWaffle splits the whole into a hundred tiles that always add up. Press a row to light its tiles. ShareWaffle shows one share of a total."
        title={d.waffle.title}
      >
        <div className="grid gap-8" key={dataset}>
          <TileWaffle groups={d.waffle.groups} label={d.waffle.label} note={d.waffle.note} unitLabel={d.waffle.unit}>
            <h4 className="text-[18px] font-semibold leading-6 text-[var(--ds-gray-1000)]">{d.waffle.heading}</h4>
            <p className="mt-2 max-w-[32rem] text-[14px] leading-6 text-[var(--ds-gray-900)] [&_b]:font-semibold [&_b]:text-[var(--ds-gray-1000)]">{d.waffle.lede}</p>
          </TileWaffle>
          <div className="grid gap-4">
            <h4 className="text-[15px] font-semibold text-[var(--ds-gray-1000)]">{d.shares.title}</h4>
            <div className="grid gap-6 md:grid-cols-3">
              {d.shares.items.map((item) => (
                <ShareWaffle color={item.color} href={item.href} key={item.text} note={item.note} text={item.text} total={d.shares.total} value={item.value} />
              ))}
            </div>
          </div>
        </div>
      </ChartDemo>

      <ChartDemo id="chart-vessel-fill"
        description="VesselFill fills a measuring glass to the share, layer on layer, with a dashed line for the next level. VesselShelf lines up small glasses of the same total."
        title={d.vessel.title}
      >
        <div className="grid gap-10" key={dataset}>
          <VesselFill fillLabel={d.vessel.fillLabel} label={d.vessel.label} layers={d.vessel.layers} mark={d.vessel.mark} note={d.vessel.note} total={d.vessel.total}>
            <h4 className="text-[18px] font-semibold leading-6 text-[var(--ds-gray-1000)]">{d.vessel.heading}</h4>
            <p className="mt-3 max-w-[30rem] text-[14px] leading-6 text-[var(--ds-gray-900)] [&_b]:font-semibold [&_b]:text-[var(--ds-gray-1000)]">{d.vessel.lede}</p>
          </VesselFill>
          <div className="grid gap-4">
            <h4 className="text-[15px] font-semibold text-[var(--ds-gray-1000)]">{d.shelf.title}</h4>
            <VesselShelf items={d.shelf.items} total={d.shelf.total} unitLabel={d.shelf.unit} />
          </div>
        </div>
      </ChartDemo>
    </div>
  );
}
