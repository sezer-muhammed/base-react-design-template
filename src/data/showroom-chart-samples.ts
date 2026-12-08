import { logBins, type Bin } from "@/lib/dot-scale";

/**
 * Sample data for the chart sections of the showroom: one real dataset and one neutral scenario, so every
 * chart shows it does not care what it is counting.
 *
 * Birds: a snapshot of the birds.sezer.ai home statistics (BIRDBASE, 11,589 species), the IUCN status of every
 * species, a few exceptions, body mass on log bins and named species. Real numbers; do not edit them by hand.
 * Projects: an invented portfolio of 2,600 projects. Scenario data, not a claim about anyone.
 */

export const BIRDS_SITE = "https://birds.sezer.ai";
export const birdHref = (id: string) => `${BIRDS_SITE}/birds/${id}`;
export const birdListHref = (field: string, value: string) => `${BIRDS_SITE}/birds?${field}=${encodeURIComponent(value)}`;

export type SampleStatus = {
  /** The value as stored, for links. */
  key: string;
  label: string;
  code: string;
  count: number;
  color: string;
};

/** IUCN statuses, least to most severe, then the extra values the data carries. Colour is light only. */
export const birdStatuses = {
  LC: { key: "Least Concern", label: "Least Concern", code: "LC", count: 8741, color: "var(--ds-green-700)" },
  NT: { key: "Near-threatened", label: "Near Threatened", code: "NT", count: 935, color: "var(--ds-amber-700)" },
  VU: { key: "Vulnerable", label: "Vulnerable", code: "VU", count: 693, color: "var(--ds-orange-700)" },
  EN: { key: "Endangered", label: "Endangered", code: "EN", count: 395, color: "var(--ds-red-700)" },
  CR: { key: "Critically Endangered", label: "Critically Endangered", code: "CR", count: 204, color: "var(--ds-red-900)" },
  EW: { key: "Extinct in the Wild", label: "Extinct in the Wild", code: "EW", count: 5, color: "var(--ds-purple-700)" },
  EX: { key: "Extinct", label: "Extinct", code: "EX", count: 165, color: "var(--ds-slate-700)" },
  PE: { key: "Possibly Extinct", label: "Possibly Extinct", code: "PE", count: 18, color: "var(--ds-pink-700)" },
  PEW: { key: "Possibly Extinct in the Wild", label: "Possibly Extinct in the Wild", code: "PEW", count: 1, color: "var(--ds-indigo-700)" },
  DD: { key: "Data Deficient", label: "Data Deficient", code: "DD", count: 38, color: "var(--ds-gray-700)" },
} as const satisfies Record<string, SampleStatus>;

const s = birdStatuses;
export const birdTotal = 11589;
export const birdAssessed = Object.values(s).reduce((sum, st) => sum + st.count, 0); // 11,195
export const birdUnassessed = birdTotal - birdAssessed; // 394
export const birdThreatened = s.VU.count + s.EN.count + s.CR.count; // 1,292
export const birdLost = s.EX.count + s.EW.count + s.PE.count + s.PEW.count; // 189

/** Fields from the same snapshot, each of all 11,589 species. */
export const birdExceptions = {
  islandEndemic: 2956,
  rangeRestricted: 1784,
  flightless: 91,
  partlyFlightless: 17,
  extinct: s.EX.count,
};

/** Species per biogeographic realm as stored. Some species carry short codes (FP, AW, IW…) with no mapping. */
const birdRealmsRaw: Record<string, number> = {
  LS: 1, Oceania: 292, AZNP: 1, EAZFIM: 1, AW: 74, PN: 2, "Madagascar & islands": 234, LNP: 1, FP: 117, AIWZ: 1, AIZ: 1, AOZ: 4, FM: 24, OSZ: 1, EFAIZM: 1,
  IPZ: 1, NPLFS: 1, FMP: 1, PO: 1, SZ: 27, NOZ: 1, PF: 10, CAZ: 1, Nearctic: 189, ZS: 1, LN: 336, PIW: 1, Australian: 1185, Wallacea: 350, CZAS: 1, SLNFP: 1,
  EAIFZ: 1, EF: 1, PI: 35, ASZ: 1, SF: 1, AIP: 1, Cosmopolitan: 72, PM: 1, LO: 4, IAP: 1, IPW: 5, NP: 75, IFP: 1, OA: 1, OL: 1, PA: 1, FL: 1, AIW: 37,
  Palearctic: 422, "Eastern Hemisphere": 126, NZPFIA: 1, p: 2, PFI: 1, FMPIAO: 1, WA: 1, IP: 345, OZ: 7, FI: 10, AZ: 25, IA: 9, PIAZ: 1, NL: 14, IPNW: 1,
  l: 1, IPA: 1, AO: 14, AI: 6, AOW: 1, CZ: 32, FIPA: 1, FPI: 4, IO: 4, EN: 1, Afrotropical: 1804, IW: 77, "New Zealand & islands": 107, OAIFM: 1, OP: 2,
  EAZ: 1, PIN: 1, EIAZ: 1, AWZ: 4, Indomalayan: 1467, Neotropical: 3942, EZ: 14, "South Polar": 33, AIFW: 1, NPI: 1,
};

/** Named realms, largest first, and the coded rest kept together as stored. */
export const birdRealms = (() => {
  const named: Record<string, number> = {};
  let coded = 0, codes = 0;
  for (const [key, count] of Object.entries(birdRealmsRaw)) {
    const label = key.replace("& islands", "& Islands");
    if (/[a-z]{3}/.test(key)) named[label] = (named[label] ?? 0) + count;
    else { coded += count; codes++; }
  }
  return {
    named: Object.entries(named).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    coded,
    codes,
    total: Object.values(birdRealmsRaw).reduce((sum, v) => sum + v, 0),
  };
})();

/** Species by average body mass (g), half-octave log bins. */
export const birdMassBins: Bin[] = [
  [2, 2.828427, 48], [2.828427, 4, 79], [4, 5.656854, 170], [5.656854, 8, 438], [8, 11.313708, 955], [11.313708, 16, 1147], [16, 22.627417, 1100],
  [22.627417, 32, 1031], [32, 45.254834, 964], [45.254834, 64, 808], [64, 90.509668, 694], [90.509668, 128, 498], [128, 181.019336, 521],
  [181.019336, 256, 431], [256, 362.038672, 347], [362.038672, 512, 302], [512, 724.077344, 279], [724.077344, 1024, 212], [1024, 1448.154688, 174],
  [1448.154688, 2048, 114], [2048, 2896.309376, 100], [2896.309376, 4096, 64], [4096, 5792.618751, 46], [5792.618751, 8192, 31],
  [8192, 11585.237503, 16], [11585.237503, 16384, 1], [16384, 23170.475006, 4], [23170.475006, 32768, 2], [32768, 46340.950012, 2],
  [46340.950012, 65536, 2], [65536, 92681.900024, 0], [92681.900024, 131072, 2], [131072, 185363.800047, 0],
].map(([min, max, count]) => ({ min, max, count }));

/** Named species with their average mass, lightest to heaviest. */
export const birdMassMarks = [
  { label: "Slender-tailed Woodstar", short: "Woodstar", value: 2.09, href: birdHref("69372cd7973ead0b6d4bffa8") },
  { label: "House Sparrow", short: "Sparrow", value: 27.44, href: birdHref("69372cd7973ead0b6d4c22dd") },
  { label: "Mallard", short: "Mallard", value: 1170.83, href: birdHref("69372cd7973ead0b6d4bfc48") },
  { label: "Bald Eagle", short: "Eagle", value: 4702.5, href: birdHref("69372cd7973ead0b6d4c074a") },
  { label: "Common Ostrich", short: "Ostrich", value: 114500, href: birdHref("69372cd7973ead0b6d4bfba0") },
];

export const formatGrams = (g: number) =>
  g >= 1000
    ? `${(g / 1000).toLocaleString("en-US", { maximumFractionDigits: g >= 10000 ? 1 : 2 })} kg`
    : `${g.toLocaleString("en-US", { maximumFractionDigits: g < 10 ? 1 : 0 })} g`;

/* ── Projects: an invented portfolio ─────────────────────────────────────────────────────────────────────── */

export const projectStatuses = {
  shipped: { key: "shipped", label: "Shipped", code: "SH", count: 1284, color: "var(--ds-green-700)" },
  review: { key: "review", label: "In review", code: "IR", count: 412, color: "var(--ds-blue-700)" },
  slipping: { key: "slipping", label: "Slipping", code: "SL", count: 98, color: "var(--ds-amber-700)" },
  blocked: { key: "blocked", label: "Blocked", code: "BL", count: 109, color: "var(--ds-orange-700)" },
  stalled: { key: "stalled", label: "Stalled", code: "ST", count: 29, color: "var(--ds-red-700)" },
  abandoned: { key: "abandoned", label: "Abandoned", code: "AB", count: 46, color: "var(--ds-slate-700)" },
  paused: { key: "paused", label: "Paused", code: "PA", count: 12, color: "var(--ds-purple-700)" },
} as const satisfies Record<string, SampleStatus>;

const p = projectStatuses;
export const projectTotal = 2600;
export const projectTriaged = Object.values(p).reduce((sum, st) => sum + st.count, 0); // 1,990
export const projectUntriaged = projectTotal - projectTriaged; // 610
export const projectAtRisk = p.slipping.count + p.blocked.count + p.stalled.count; // 236
export const projectStopped = p.abandoned.count + p.paused.count; // 58

/** Each of all 2,600 projects. */
export const projectExceptions = {
  noOwner: 312,
  missedFirstDeadline: 744,
  legacyStack: 181,
  abandoned: p.abandoned.count,
};

/** Projects by team, for a second treemap. */
export const projectTeams = [
  { label: "Platform", count: 640 },
  { label: "Payments", count: 412 },
  { label: "Mobile", count: 388 },
  { label: "Growth", count: 351 },
  { label: "Data", count: 296 },
  { label: "Design systems", count: 174 },
  { label: "Security", count: 121 },
  { label: "Support tools", count: 96 },
  { label: "Unassigned", count: 122 },
];

/** From idea to profit: how many projects reach each stage. */
export const projectStages = [
  { label: "Ideas", code: "ID", count: 9400 },
  { label: "Proposed", code: "PR", count: 2600 },
  { label: "Funded", code: "FU", count: 1180 },
  { label: "Built", code: "BU", count: 640 },
  { label: "Launched", code: "LA", count: 296 },
  { label: "Profitable", code: "PF", count: 41 },
];

/** Bundle size of every project, in kB, on half-octave log bins. */
export const projectSizeBins: Bin[] = (() => {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sizes = Array.from({ length: projectTotal }, () => 10 ** (0.4 + ((random() + random() + random() + random()) / 4) * 4.4));
  return logBins(sizes, 2);
})();

export const projectSizeMarks = [
  { label: "Icon set", short: "Icons", value: 48 },
  { label: "Checkout", short: "Checkout", value: 640 },
  { label: "Editor", short: "Editor", value: 2400 },
  { label: "Maps SDK", short: "Maps", value: 21000 },
];

export const formatKb = (kb: number) =>
  kb >= 1000 ? `${(kb / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} MB` : `${Math.round(kb)} kB`;

export type ChartDataset = "birds" | "projects";
export const chartDatasetOptions: { label: string; value: ChartDataset }[] = [
  { label: "Bird species", value: "birds" },
  { label: "Projects", value: "projects" },
];
