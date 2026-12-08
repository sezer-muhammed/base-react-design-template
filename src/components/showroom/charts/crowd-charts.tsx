"use client";

import { FlockShare, type FlockGroup } from "@/components/ui/charts/flock-share";
import { LogSteps, type LogStep, type LogStepsOff } from "@/components/ui/charts/log-steps";
import { MediaGroups, type MediaGroup } from "@/components/ui/charts/media-groups";
import { formatCount, formatShare } from "@/components/ui/charts/chart-kit";
import {
  birdAssessed,
  birdHref,
  birdListHref,
  birdLost,
  birdStatuses as bs,
  birdThreatened,
  birdTotal,
  birdUnassessed,
  projectAtRisk,
  projectStages,
  projectStatuses as ps,
  projectTotal,
  projectTriaged,
  projectUntriaged,
} from "@/data/showroom-chart-samples";
import { ChartDemo, DatasetSwitch, useChartDataset } from "./chart-demo";

/* ── Birds: one bird for every 50 species; the IUCN scale as stairs; nine threatened species ─────────────── */

const birdFlock: FlockGroup[] = [
  { label: bs.LC.label, value: bs.LC.count, kind: "plain" },
  { label: bs.NT.label, value: bs.NT.count, color: bs.NT.color },
  { label: bs.VU.label, value: bs.VU.count, color: bs.VU.color },
  { label: bs.EN.label, value: bs.EN.count, color: bs.EN.color },
  { label: bs.CR.label, value: bs.CR.count, color: bs.CR.color },
  { label: "Extinct or possibly extinct", value: birdLost, kind: "outline" },
  { label: bs.DD.label, value: bs.DD.count, kind: "faint" },
  { label: "Not assessed", value: birdUnassessed, kind: "faint" },
];

const birdSteps: LogStep[] = [bs.LC, bs.NT, bs.VU, bs.EN, bs.CR, bs.EW, bs.EX].map((st) => ({
  label: st.label,
  code: st.code,
  value: st.count,
  color: st.color,
  href: birdListHref("iucn_status", st.key),
}));

const birdOff: LogStepsOff[] = [
  { label: bs.PE.label, value: bs.PE.count, color: bs.PE.color },
  { label: bs.PEW.label, value: bs.PEW.count, color: bs.PEW.color },
  { label: bs.DD.label, value: bs.DD.count, color: bs.DD.color },
  { label: "Not assessed", value: birdUnassessed },
];

const photo = (file: string, width: number, height: number, position?: string) => ({ src: `/showroom/charts/birds/${file}.jpg`, width, height, position });
const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

/** Nine real species; status and id from the same snapshot, photos free-licence files from Wikimedia Commons. */
const birdFaces: MediaGroup[] = [
  {
    ...faceGroup(bs.CR),
    items: [
      { title: "Kakapo", subtitle: "Strigops habroptilus", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c0c01"), image: photo("kakapo", 344, 450, "50% 35%"), credit: { text: "Department of Conservation", href: commons("Sirocco_full_length_portrait.jpg"), licence: "CC BY 2.0" } },
      { title: "Philippine Eagle", subtitle: "Pithecophaga jefferyi", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c06bf"), image: photo("philippine-eagle", 436, 600, "50% 30%"), credit: { text: "Aimee Valencia", href: commons("Pamarayeg_IIIx2.jpg"), licence: "CC BY 4.0" } },
      { title: "Spoon-billed Sandpiper", subtitle: "Calidris pygmaea", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c045d"), image: photo("spoon-billed-sandpiper", 600, 400), credit: { text: "JJ Harrison", href: commons("Eurynorhynchus_pygmeus_2_-_Pak_Thale.jpg"), licence: "CC BY-SA 3.0" } },
    ],
  },
  {
    ...faceGroup(bs.EN),
    items: [
      { title: "Kea", subtitle: "Nestor notabilis", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c0c02"), image: photo("kea", 450, 600, "50% 40%"), credit: { text: "Markus Koljonen", href: commons("Kea.jpg"), licence: "CC BY-SA 3.0" } },
      { title: "Whooping Crane", subtitle: "Grus americana", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c0356"), image: photo("whooping-crane", 435, 600, "50% 25%"), credit: { text: "Sasata", href: commons("Grus_americana_Sasata.jpg"), licence: "CC BY-SA 3.0" } },
      { title: "Galapagos Penguin", subtitle: "Spheniscus mendiculus", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c0516"), image: photo("galapagos-penguin", 600, 400), credit: { text: "Charles J. Sharp", href: commons("Gal%C3%A1pagos_penguin_(Spheniscus_mendiculus)_male.jpg"), licence: "CC BY-SA 3.0" } },
    ],
  },
  {
    ...faceGroup(bs.VU),
    items: [
      { title: "Atlantic Puffin", subtitle: "Fratercula arctica", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c04ef"), image: photo("atlantic-puffin", 600, 600), credit: { text: "Charles J. Sharp", href: commons("Puffin_(Fratercula_arctica).jpg"), licence: "CC BY-SA 4.0" } },
      { title: "Shoebill", subtitle: "Balaeniceps rex", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c067b"), image: photo("shoebill", 400, 600, "50% 25%"), credit: { text: "zeroexposure on Flickr", href: commons("Entebbe_Shoe_Bill_Stork.jpg"), licence: "CC BY 2.0" } },
      { title: "Hyacinth Macaw", subtitle: "Anodorhynchus hyacinthinus", subtitleItalic: true, href: birdHref("69372cd7973ead0b6d4c0cad"), image: photo("hyacinth-macaw", 480, 600, "50% 35%"), credit: { text: "Giles Laurent", href: commons("104_Hyacinth_macaw_with_Pink_Ip%C3%AA_tree_in_background_in_Encontro_das_%C3%81guas_State_Park_Photo_by_Giles_Laurent.jpg"), licence: "CC BY-SA 4.0" } },
    ],
  },
];

function faceGroup(st: (typeof bs)["CR" | "EN" | "VU"]) {
  return {
    key: st.code.toLowerCase(),
    label: st.label,
    code: st.code,
    color: st.color,
    count: st.count,
    description: `species, ${formatShare(st.count, birdAssessed, 1)} of the assessed`,
    href: birdListHref("iucn_status", st.key),
  };
}

/* ── Projects: an invented portfolio ─────────────────────────────────────────────────────────────────────── */

const projectFlock: FlockGroup[] = [
  { label: ps.shipped.label, value: ps.shipped.count, kind: "plain" },
  { label: ps.review.label, value: ps.review.count, color: ps.review.color },
  { label: ps.slipping.label, value: ps.slipping.count, color: ps.slipping.color },
  { label: ps.blocked.label, value: ps.blocked.count, color: ps.blocked.color },
  { label: ps.stalled.label, value: ps.stalled.count, color: ps.stalled.color },
  { label: "Abandoned or paused", value: ps.abandoned.count + ps.paused.count, kind: "outline" },
  { label: "Not triaged", value: projectUntriaged, kind: "faint" },
];

const stageColors = ["var(--ds-sky-700)", "var(--ds-sky-700)", "var(--ds-teal-700)", "var(--ds-teal-700)", "var(--ds-green-700)", "var(--ds-green-700)"];
const projectSteps: LogStep[] = projectStages.map((st, i) => ({ label: st.label, code: st.code, value: st.count, color: stageColors[i] }));

const projectFaces: MediaGroup[] = [
  {
    key: "stalled", label: ps.stalled.label, code: ps.stalled.code, color: ps.stalled.color, count: ps.stalled.count,
    description: `projects, ${formatShare(ps.stalled.count, projectTriaged, 1)} of the triaged`,
    items: [
      { title: "Billing v3", subtitle: "Payments" },
      { title: "Offline sync", subtitle: "Mobile" },
    ],
  },
  {
    key: "blocked", label: ps.blocked.label, code: ps.blocked.code, color: ps.blocked.color, count: ps.blocked.count,
    description: `projects, ${formatShare(ps.blocked.count, projectTriaged, 1)} of the triaged`,
    items: [
      { title: "Partner sign-in", subtitle: "Security" },
      { title: "Search rewrite", subtitle: "Platform" },
      { title: "Data retention", subtitle: "Data" },
    ],
  },
  {
    key: "slipping", label: ps.slipping.label, code: ps.slipping.code, color: ps.slipping.color, count: ps.slipping.count,
    description: `projects, ${formatShare(ps.slipping.count, projectTriaged, 1)} of the triaged`,
    items: [
      { title: "Onboarding tour", subtitle: "Growth" },
      { title: "Theme tokens", subtitle: "Design systems" },
      { title: "Refund flow", subtitle: "Support tools" },
    ],
  },
];

const BIRD_NOTE = `n = ${formatCount(birdTotal)} species, ${formatCount(birdAssessed)} assessed · field: iucn_status · BIRDBASE snapshot`;
const PROJECT_NOTE = `An invented portfolio of ${formatCount(projectTotal)} projects; scenario data.`;

function FacesIntro({ count, lede, rest }: { count: number; lede: string; rest: string }) {
  return (
    <>
      <p className="text-balance text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--ds-gray-1000)] sm:text-[34px]">
        <b className="font-bold tabular-nums">{formatCount(count)}</b> {rest}
      </p>
      <p className="mt-3 max-w-[36rem] text-[14px] leading-6 text-[var(--ds-gray-900)]">{lede}</p>
    </>
  );
}

/** FlockShare, LogSteps and MediaGroups with either dataset. */
export function CrowdChartsShowcase() {
  const [dataset, setDataset] = useChartDataset();
  const birds = dataset === "birds";
  return (
    <div className="grid gap-4">
      <DatasetSwitch onChange={setDataset} value={dataset} />

      <ChartDemo id="chart-flock-share"
        description={
          birds
            ? "About 1 in 9 assessed species is threatened. The coloured birds are at risk; the outlines are species already gone. They fly in, then line up by status."
            : `${formatCount(projectAtRisk)} of ${formatCount(projectTriaged)} triaged projects are at risk. Each dot is ten projects; the outlines have stopped.`
        }
        title={birds ? "How safe every species is, one bird for every 50" : "Every project this year, one dot for every 10"}
      >
        {birds ? (
          <FlockShare groups={birdFlock} key="birds" label="Bird species by IUCN status" markLabel="bird" note={BIRD_NOTE} perMark={50} unitLabel="species" />
        ) : (
          <FlockShare glyph="dot" groups={projectFlock} key="projects" label="Projects this year by status" markLabel="dot" note={PROJECT_NOTE} perMark={10} unitLabel="projects" />
        )}
      </ChartDemo>

      <ChartDemo id="chart-log-steps"
        description={
          birds
            ? `Each step down the scale holds fewer species. Then the last one rises again: ${formatCount(bs.EX.count)} species are already extinct.`
            : `Of ${formatCount(projectStages[0].count)} ideas, ${formatCount(projectStages[projectStages.length - 1].count)} became profitable projects. The pills say how much each step shrinks.`
        }
        title={birds ? "From Least Concern to Extinct, step by step" : "From idea to profit, step by step"}
      >
        {birds ? (
          <LogSteps key="birds" label="Species per IUCN status" note={`n = ${formatCount(birdAssessed - bs.PE.count - bs.PEW.count - bs.DD.count)} species on the scale, of ${formatCount(birdTotal)} · field: iucn_status · BIRDBASE snapshot.`} off={birdOff} steps={birdSteps} unitLabel="species" />
        ) : (
          <LogSteps key="projects" label="Projects reaching each stage" note={PROJECT_NOTE} steps={projectSteps} unitLabel="projects" />
        )}
      </ChartDemo>

      <ChartDemo id="chart-media-groups"
        description={birds ? "A count becomes faces: one row per status, from the most urgent, with a few of the species in it." : "The same layout with no pictures: each card shows the initials of the project and its team."}
        title={birds ? "Faces of the threatened list" : "The projects at risk, by name"}
      >
        {birds ? (
          <MediaGroups
            groups={birdFaces}
            id="faces-birds"
            intro={
              <FacesIntro
                count={birdThreatened}
                lede={`That is ${formatShare(birdThreatened, birdAssessed, 1)} of the ${formatCount(birdAssessed)} species with an IUCN assessment. Each row below is one status, from the most urgent.`}
                rest="bird species are threatened. Here are nine of them."
              />
            }
            key="birds"
            label="Threatened species by status"
            note={`${BIRD_NOTE}. Photos from Wikimedia Commons under the licences named on each card.`}
            unitLabel="species"
          />
        ) : (
          <MediaGroups
            groups={projectFaces}
            id="faces-projects"
            intro={
              <FacesIntro
                count={projectAtRisk}
                lede={`That is ${formatShare(projectAtRisk, projectTriaged, 1)} of the ${formatCount(projectTriaged)} triaged projects. Each row below is one state, from the most stuck.`}
                rest="projects are at risk. Here are eight of them."
              />
            }
            key="projects"
            label="Projects at risk by state"
            note={PROJECT_NOTE}
            unitLabel="projects"
          />
        )}
      </ChartDemo>
    </div>
  );
}
