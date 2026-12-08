"use client";

import { FlowRiver } from "@/components/ui/charts/flow-river";
import { RingClock } from "@/components/ui/charts/ring-clock";
import { SoftTreemap, type TreemapGroup, type TreemapItem } from "@/components/ui/charts/soft-treemap";
import { formatCount, formatShare } from "@/lib/chart-scales";
import type { ChartNode } from "@/lib/flow-layout";
import {
  birdAssessed,
  birdListHref,
  birdLost,
  birdRealms,
  birdStatuses as b,
  birdThreatened,
  birdTotal,
  birdUnassessed,
  projectAtRisk,
  projectStatuses as p,
  projectStopped,
  projectTeams,
  projectTotal,
  projectTriaged,
  projectUntriaged,
  type SampleStatus,
} from "@/data/showroom-chart-samples";
import { ChartDemo, DatasetSwitch, useChartDataset } from "./chart-demo";

/** Parts of a whole: SoftTreemap, FlowRiver and RingClock, on the birds or on the projects. */
export function PartChartsShowcase() {
  const [dataset, setDataset] = useChartDataset();
  const d = dataset === "birds" ? birds : projects;
  return (
    <div className="grid gap-4">
      <DatasetSwitch onChange={setDataset} value={dataset} />
      <ChartDemo id="chart-soft-treemap" description={d.treemap.description} title={d.treemap.title}>
        <SoftTreemap groups={d.treemap.groups} label={d.treemap.label} note={d.treemap.note} shareOf={d.treemap.shareOf} unitLabel={d.unit} />
      </ChartDemo>
      <ChartDemo id="chart-soft-treemap-2" description={d.second.description} title={d.second.title}>
        <SoftTreemap height={(w) => (w < 560 ? Math.round(w * 1.6) : Math.round(Math.min(380, w * 0.34)))} items={d.second.items} label={d.second.label} note={d.second.note} unitLabel={d.unit} />
      </ChartDemo>
      <ChartDemo id="chart-flow-river" description={d.river.description} title={d.river.title}>
        <FlowRiver columns={d.river.columns} label={d.river.label} note={d.river.note} root={d.tree} unitLabel={d.unit} />
      </ChartDemo>
      <ChartDemo id="chart-ring-clock" description={d.ring.description} title={d.ring.title}>
        <RingClock
          centre={d.ring.centre}
          label={d.ring.label}
          note={d.ring.note}
          openCentre={d.ring.openCentre}
          openIds={d.ring.openIds}
          openLabel={d.ring.openLabel}
          root={d.tree}
          share={d.ring.share}
          unitLabel={d.unit}
        />
      </ChartDemo>
    </div>
  );
}

const node = (st: SampleStatus, href?: string): ChartNode => ({ id: st.code, label: st.label, code: st.code, value: st.count, color: st.color, href });
const item = (st: SampleStatus, extra: Partial<TreemapItem> = {}): TreemapItem => ({ label: st.label, code: st.code, value: st.count, color: st.color, ...extra });
const group = (id: string, label: string, color: string, children: ChartNode[]): ChartNode => ({
  id, label, color, children, value: children.reduce((s, c) => s + c.value, 0),
});

/* ── Birds: real numbers (BIRDBASE snapshot) ─────────────────────────────────────────────────────────────── */

const statusHref = (st: SampleStatus) => birdListHref("iucn_status", st.key);
const birdNode = (st: SampleStatus) => node(st, statusHref(st));
const birdItem = (st: SampleStatus, extra: Partial<TreemapItem> = {}) => item(st, { href: statusHref(st), ...extra });
const realmHues = ["sky", "teal", "green", "amber", "orange", "red", "purple", "indigo"].map((h) => `var(--ds-${h}-700)`);
const realmShort: Record<string, string> = {
  Neotropical: "Neotrop.", Afrotropical: "Afrotrop.", Indomalayan: "Indomal.", Australian: "Austral.", Palearctic: "Palearc.",
  "Madagascar & Islands": "Madag.", "Eastern Hemisphere": "E. Hem.", "New Zealand & Islands": "NZ", Cosmopolitan: "Cosmo.", "South Polar": "S. Polar",
};

const birdTree: ChartNode = {
  id: "all", label: "All species", value: birdTotal, color: "var(--ds-gray-600)", children: [
    group("assessed", "Assessed", "var(--ds-green-700)", [
      group("g-lc", "Least Concern", b.LC.color, [birdNode(b.LC)]),
      group("g-nt", "Near Threatened", b.NT.color, [birdNode(b.NT)]),
      group("g-th", "Threatened", b.EN.color, [birdNode(b.VU), birdNode(b.EN), birdNode(b.CR)]),
      group("g-lost", "Lost or possibly lost", b.EX.color, [birdNode(b.EX), birdNode(b.PE), birdNode(b.EW), birdNode(b.PEW)]),
      group("g-dd", "Data Deficient", b.DD.color, [birdNode(b.DD)]),
    ]),
    { id: "na", label: "Not assessed", code: "NA", value: birdUnassessed },
  ],
};

const birds = {
  unit: "species",
  tree: birdTree,
  treemap: {
    title: "How safe every species is, by IUCN status",
    description: (
      <>
        <b className="font-semibold text-[var(--ds-gray-1000)]">{formatCount(birdThreatened)}</b> threatened, {formatShare(birdThreatened, birdAssessed, 1)} of
        the {formatCount(birdAssessed)} assessed. Each room is as large as its number of species.
      </>
    ),
    label: "All species by IUCN status",
    shareOf: birdTotal,
    note: `n = ${formatCount(birdTotal)} species, ${formatCount(birdAssessed)} assessed · field: iucn_status · BIRDBASE. Every status has a room; the smallest, too small to label, are named in the list.`,
    groups: [
      { label: "Not threatened", items: [birdItem(b.LC), birdItem(b.NT)] },
      { label: "Threatened", emphasis: true, color: b.EN.color, items: [birdItem(b.VU, { emphasis: true }), birdItem(b.EN, { emphasis: true }), birdItem(b.CR, { emphasis: true })] },
      { label: "Unknown", items: [{ label: "Not assessed", code: "NA", value: birdUnassessed, hatched: true }, birdItem(b.DD)] },
      { label: "Extinct or possibly", items: [birdItem(b.EX, { emphasis: true }), birdItem(b.PE, { emphasis: true }), birdItem(b.EW, { emphasis: true }), birdItem(b.PEW, { emphasis: true })] },
    ] satisfies TreemapGroup[],
  },
  second: {
    title: "Where they live, by biogeographic realm",
    description: (
      <>
        <b className="font-semibold text-[var(--ds-gray-1000)]">{birdRealms.named[0].label}</b> alone holds {formatShare(birdRealms.named[0].count, birdRealms.total)} of all species.
      </>
    ),
    label: "Species by biogeographic realm",
    note: `${formatCount(birdRealms.coded)} species carry one of ${birdRealms.codes} short realm codes in the data (such as FP, AW, IW). They are kept together in the hatched room, as stored. n = ${formatCount(birdRealms.total)} · field: biogeographic_realm.`,
    items: [
      ...birdRealms.named.map((r, i): TreemapItem => ({
        label: r.label,
        short: r.label.replace(" & Islands", ""),
        code: realmShort[r.label] ?? r.label,
        value: r.count,
        color: realmHues[i % realmHues.length],
        href: birdListHref("realm", r.label.replace("& Islands", "& islands")),
      })),
      { label: `Other, stored as short codes (${birdRealms.codes} codes)`, short: "Coded", code: "Codes", value: birdRealms.coded, hatched: true },
    ],
  },
  river: {
    title: "Where every species stands with the IUCN",
    description: (
      <>
        <b className="font-semibold text-[var(--ds-gray-1000)]">{formatCount(birdThreatened)}</b> species are threatened and {formatCount(b.EX.count)} are already gone.
        Point at a status to follow its path.
      </>
    ),
    columns: ["All species", "Assessed?", "Group", "Status"],
    label: "Species by IUCN status",
    note: `n = ${formatCount(birdTotal)} species, ${formatCount(birdAssessed)} assessed · field: iucn_status · BIRDBASE.`,
  },
  ring: {
    title: "How safe every species is, ring by ring",
    description: "Inner ring: assessed or not. Middle: the group. Outer: the status.",
    label: "Rings of IUCN status",
    note: `n = ${formatCount(birdTotal)} species, ${formatCount(birdAssessed)} assessed · field: iucn_status · BIRDBASE.`,
    openIds: [b.VU, b.EN, b.CR, b.EX, b.PE, b.EW, b.PEW].map((st) => st.code),
    openLabel: "Open up the threatened",
    centre: { value: formatCount(birdThreatened), label: `threatened, ${formatShare(birdThreatened, birdAssessed)} of the ${formatCount(birdAssessed)} assessed` },
    openCentre: { value: formatCount(birdThreatened + birdLost), label: "threatened, or lost and possibly lost" },
    share: (n: ChartNode) => (n.id === "na" || n.id === "all" ? "–" : n.id === "assessed" ? "100%" : formatShare(n.value, birdAssessed)),
  },
};

/* ── Projects: an invented portfolio ─────────────────────────────────────────────────────────────────────── */

const projectTree: ChartNode = {
  id: "all", label: "All projects", value: projectTotal, color: "var(--ds-gray-600)", children: [
    group("triaged", "Triaged", "var(--ds-blue-700)", [
      group("g-done", "Done", p.shipped.color, [node(p.shipped)]),
      group("g-active", "Active", p.review.color, [node(p.review)]),
      group("g-risk", "At risk", p.blocked.color, [node(p.slipping), node(p.blocked), node(p.stalled)]),
      group("g-stopped", "Stopped", p.abandoned.color, [node(p.abandoned), node(p.paused)]),
    ]),
    { id: "untriaged", label: "Not triaged", value: projectUntriaged },
  ],
};
const teamHues = ["blue", "teal", "purple", "amber", "green", "pink", "red", "sky"].map((h) => `var(--ds-${h}-700)`);

const projects = {
  unit: "projects",
  tree: projectTree,
  treemap: {
    title: "Every project this year, by status",
    description: (
      <>
        <b className="font-semibold text-[var(--ds-gray-1000)]">{formatCount(projectAtRisk)}</b> at risk, {formatShare(projectAtRisk, projectTriaged, 1)} of the {formatCount(projectTriaged)} triaged.
        Each room is as large as its number of projects.
      </>
    ),
    label: "Projects by status",
    shareOf: projectTotal,
    note: "Sample data: an invented portfolio of 2,600 projects. Not triaged is hatched: no status is known yet.",
    groups: [
      { label: "Done", items: [item(p.shipped)] },
      { label: "Active", items: [item(p.review)] },
      { label: "At risk", emphasis: true, color: p.blocked.color, items: [item(p.slipping, { emphasis: true }), item(p.blocked, { emphasis: true }), item(p.stalled, { emphasis: true })] },
      { label: "Stopped", items: [item(p.abandoned), item(p.paused)] },
      { label: "Unknown", items: [{ label: "Not triaged", value: projectUntriaged, hatched: true }] },
    ] satisfies TreemapGroup[],
  },
  second: {
    title: "Who owns them, by team",
    description: (
      <>
        <b className="font-semibold text-[var(--ds-gray-1000)]">{projectTeams[0].label}</b> alone owns {formatShare(projectTeams[0].count, projectTotal)} of all projects.
      </>
    ),
    label: "Projects by team",
    note: "Sample data. Unassigned projects are hatched: they have no team yet.",
    items: projectTeams.map((t, i): TreemapItem =>
      t.label === "Unassigned"
        ? { label: t.label, value: t.count, hatched: true }
        : { label: t.label, value: t.count, color: teamHues[i % teamHues.length] },
    ),
  },
  river: {
    title: "Where every project stands",
    description: (
      <>
        <b className="font-semibold text-[var(--ds-gray-1000)]">{formatCount(projectAtRisk)}</b> projects are at risk and {formatCount(projectStopped)} have stopped.
        Point at a status to follow its path.
      </>
    ),
    columns: ["All projects", "Triaged?", "Group", "Status"],
    label: "Projects by status",
    note: "Sample data: an invented portfolio of 2,600 projects.",
  },
  ring: {
    title: "Every project, ring by ring",
    description: "Inner ring: triaged or not. Middle: the group. Outer: the status.",
    label: "Rings of project status",
    note: "Sample data: an invented portfolio of 2,600 projects.",
    openIds: [p.slipping, p.blocked, p.stalled, p.abandoned, p.paused].map((st) => st.code),
    openLabel: "Open up the small slices",
    centre: { value: formatCount(projectAtRisk), label: `at risk, ${formatShare(projectAtRisk, projectTriaged)} of the ${formatCount(projectTriaged)} triaged` },
    openCentre: { value: formatCount(projectAtRisk + projectStopped), label: "at risk or stopped" },
    share: (n: ChartNode) => (n.id === "untriaged" || n.id === "all" ? "–" : formatShare(n.value, projectTriaged)),
  },
};
