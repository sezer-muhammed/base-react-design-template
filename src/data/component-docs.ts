export type ComponentPreviewKind =
  | "action-bar"
  | "badge"
  | "button"
  | "calendar"
  | "card"
  | "data-panel"
  | "data-table"
  | "gauge"
  | "info-tooltip"
  | "progress-cell"
  | "record-card"
  | "record-table"
  | "recursive-menu"
  | "search-filter-header"
  | "state-block"
  | "status-signal"
  | "surface"
  | "toggle-cell"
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

export type ComponentDoc = {
  api: string[];
  category: string;
  color: string;
  description: string;
  name: string;
  preview: ComponentPreviewKind;
  slug: string;
  source: string;
  usage: string;
  whenToUse: string;
};

export const componentDocs = [
  {
    api: ["variant: primary | secondary | ghost", "size: sm | md", "icon?: LucideIcon"],
    category: "Inputs & actions",
    color: "var(--ds-blue-700)",
    description: "Ink buttons with a soft inner rim of light that sink when pressed and spring back when let go.",
    name: "Button",
    preview: "button",
    slug: "button",
    source: "src/components/ui/button.tsx",
    usage: "Use primary buttons for the main action in a surface and secondary or ghost buttons for supporting actions.",
    whenToUse: "Use for an intentional user action such as save, create, confirm, or navigate.",
  },
  {
    api: ["tone: gray | blue | green | amber | red | teal", "children: ReactNode"],
    category: "Foundations",
    color: "var(--ds-gray-1000)",
    description: "A small status label that keeps the container neutral and carries color through a signal dot.",
    name: "Badge",
    preview: "badge",
    slug: "badge",
    source: "src/components/ui/badge.tsx",
    usage: "Use badges for compact metadata, state labels, and filters that need to scan without dominating the surface.",
    whenToUse: "Use when a short label needs a small amount of visual emphasis.",
  },
  {
    api: ["tone: default | muted | accent | warning | dark | frost", "depth: flat | base | lifted | deep | glass", "density: compact | md | spacious"],
    category: "Foundations",
    color: "var(--ds-gray-1000)",
    description: "A frosted card: translucent page colour, a soft blur and a hairline rim. Accent and warning tones add a line of light along the top edge, never a coloured box.",
    name: "Card",
    preview: "card",
    slug: "card",
    source: "src/components/ui/card.tsx",
    usage: "Use cards inside a page layout when a group of information needs a clear boundary and internal rhythm.",
    whenToUse: "Use for a focused unit of information or a small product workflow.",
  },
  {
    api: ["tone: flat | raised | sunken | frost", "HTML section attributes"],
    category: "Foundations",
    color: "var(--ds-gray-1000)",
    description: "A lower-level semantic surface for page regions that should not read as a floating card.",
    name: "Surface",
    preview: "surface",
    slug: "surface",
    source: "src/components/ui/surface.tsx",
    usage: "Use for large page sections, table frames, panels, and compositions that contain their own hierarchy.",
    whenToUse: "Use when the container is a structural region rather than a single content card.",
  },
  {
    api: ["variant: dot | inline | pill | cell | glass", "color: string", "pulse?: boolean"],
    category: "Foundations",
    color: "var(--ds-green-700)",
    description: "The shared signal language for health, status, mode, and activity across the system.",
    name: "Status Signal",
    preview: "status-signal",
    slug: "status-signal",
    source: "src/components/ui/status-signal.tsx",
    usage: "Use color as a signal only: keep the surrounding surface neutral and pair the dot with a readable label.",
    whenToUse: "Use for active, ready, degraded, queued, or live state communication.",
  },
  {
    api: ["align: left | right | split", "children: ReactNode"],
    category: "Inputs & actions",
    color: "var(--ds-blue-700)",
    description: "A shared row rhythm for grouping actions without inventing local spacing rules.",
    name: "Action Bar",
    preview: "action-bar",
    slug: "action-bar",
    source: "src/components/ui/action-bar.tsx",
    usage: "Use at the end of headers, forms, and detail panels to establish predictable action alignment.",
    whenToUse: "Use whenever two or more actions need a deliberate relationship.",
  },
  {
    api: ["title: string", "summary?: string", "action?: ReactNode", "padded?: boolean", "tone?: flat | raised | sunken | frost"],
    category: "Layout",
    color: "var(--ds-teal-700)",
    description: "A titled surface with a consistent section header and optional content padding.",
    name: "Data Panel",
    preview: "data-panel",
    slug: "data-panel",
    source: "src/components/ui/data-panel.tsx",
    usage: "Use as the primary wrapper for tables, charts, settings groups, and runtime panels.",
    whenToUse: "Use when content needs a title, description, and action area above its body.",
  },
  {
    api: ["value: number", "color?: string", "showValue?: boolean"],
    category: "Data display",
    color: "var(--ds-teal-700)",
    description: "A quiet inline progress bar designed for dense tables and operational lists.",
    name: "Progress Cell",
    preview: "progress-cell",
    slug: "progress-cell",
    source: "src/components/ui/progress-cell.tsx",
    usage: "Use for completion, capacity, rollout, or throughput values where a full chart would be excessive.",
    whenToUse: "Use for a bounded 0–100 value that benefits from a quick visual scan.",
  },
  {
    api: ["checked: boolean", "onChange: () => void"],
    category: "Inputs & actions",
    color: "var(--ds-green-700)",
    description: "A compact binary control that works well inside settings rows and data tables.",
    name: "Toggle Cell",
    preview: "toggle-cell",
    slug: "toggle-cell",
    source: "src/components/ui/toggle-cell.tsx",
    usage: "Use for immediate on/off settings where the current value should remain visible in context.",
    whenToUse: "Use for a reversible boolean preference or capability.",
  },
  {
    api: ["columns: TableColumn<T>[]", "rows: T[]", "getRowId: (row) => string", "onRowClick?: (row) => void"],
    category: "Data display",
    color: "var(--ds-gray-1000)",
    description: "An interaction-ready table with keyboard row activation, hover treatment, and explicit column rendering.",
    name: "Record Table",
    preview: "record-table",
    slug: "record-table",
    source: "src/components/ui/record-table.tsx",
    usage: "Use for operational records where selection, sorting, and row-level actions are part of the workflow.",
    whenToUse: "Use when table rows represent actionable product records.",
  },
  {
    api: ["columns: TableColumn<T>[]", "rows: T[]", "row.id: string"],
    category: "Data display",
    color: "var(--ds-gray-1000)",
    description: "A presentation-focused table for stable data where row interaction is handled elsewhere.",
    name: "Data Table",
    preview: "data-table",
    slug: "data-table",
    source: "src/components/ui/data-table.tsx",
    usage: "Use for read-only summaries, comparison lists, and compact data blocks.",
    whenToUse: "Use when the table is primarily for scanning rather than selecting records.",
  },
  {
    api: ["componentId: string", "title: ReactNode", "description?: ReactNode", "tone?: Card tone", "footer?: ReactNode"],
    category: "Data display",
    color: "var(--ds-blue-700)",
    description: "A frosted card for one record: title, description, content and footer; a tone is a line of light on the top edge.",
    name: "Record Card",
    preview: "record-card",
    slug: "record-card",
    source: "src/components/ui/record-card.tsx",
    usage: "Use when a record needs a responsive card representation alongside or instead of a table.",
    whenToUse: "Use for mobile-first record summaries or heterogeneous data.",
  },
  {
    api: ["variant?: \"ring\" | \"arc\"", "value?: number", "rings?: { label, value, color? }[]", "label?: string", "unit?: string", "word?: string", "color?: string", "size?: number"],
    category: "Data display",
    color: "var(--ds-amber-700)",
    description: "A ring clock: each value is a ring swept from twelve o'clock, colour only as light. variant=\"arc\" is a thin 270° arc with a glowing cap at the value.",
    name: "Gauge",
    preview: "gauge",
    slug: "gauge",
    source: "src/components/ui/gauge.tsx",
    usage: "Use sparingly for a share out of 100 where the shape helps recognition; pass rings to show two or three related values inside one another.",
    whenToUse: "Use for capacity, uptime, budget, or health summaries.",
  },
  {
    api: ["label: string", "description: string", "color: string", "side?: top | bottom", "variant?: bloom | thread"],
    category: "Feedback",
    color: "var(--ds-blue-700)",
    description: "A label whose dot of light grows into an explanation on hover or focus (or joins it with a thread of light).",
    name: "Info Tooltip",
    preview: "info-tooltip",
    slug: "info-tooltip",
    source: "src/components/ui/info-tooltip.tsx",
    usage: "Use when additional context is helpful but would make the primary layout noisy.",
    whenToUse: "Use for definitions, units, or operational context that is not essential to every scan.",
  },
  {
    api: ["componentId: string", "title: string", "description: string", "color: string", "loading?: boolean", "look?: \"panel\" | \"skeleton\" | \"dots\"", "action?: string | ReactNode"],
    category: "Feedback",
    color: "var(--ds-amber-700)",
    description: "An empty, loading or error panel with a way out. A dot of light says the state; while loading a slow line of light slides instead of a spinner. look=\"skeleton\" breathes the shape of the content, look=\"dots\" gathers eight dots into a turning ring.",
    name: "State Block",
    preview: "state-block",
    slug: "state-block",
    source: "src/components/ui/state-block.tsx",
    usage: "Use when a product surface has no content yet, is loading, or needs the user to recover.",
    whenToUse: "Use instead of leaving a blank region or writing one-off state markup.",
  },
  {
    api: ["children?: ReactNode", "onQueryChange: (query) => void", "placeholder: string", "query: string"],
    category: "Inputs & actions",
    color: "var(--ds-blue-700)",
    description: "A search and filter header that keeps query input and secondary controls aligned across layouts.",
    name: "Search Filter Header",
    preview: "search-filter-header",
    slug: "search-filter-header",
    source: "src/components/ui/search-filter-header.tsx",
    usage: "Use above tables, lists, and catalogs where search and filters are part of the first interaction.",
    whenToUse: "Use for collection views with more than a few records.",
  },
  {
    api: ["items: RecursiveMenuItem[]", "children?: RecursiveMenuItem[]", "status?: active | draft | ready"],
    category: "Navigation",
    color: "var(--ds-teal-700)",
    description: "A nested navigation tree with expandable branches and status signals.",
    name: "Recursive Menu",
    preview: "recursive-menu",
    slug: "recursive-menu",
    source: "src/components/ui/recursive-menu.tsx",
    usage: "Use for product maps, workspace navigation, taxonomies, and nested configuration areas.",
    whenToUse: "Use when navigation has meaningful hierarchy rather than a flat list.",
  },
  {
    api: ["mode: single | range", "value?: Date", "range?: DateRange", "onChange?: (date) => void", "variant?: month | week", "agenda?: (date) => CalendarEvent[]"],
    category: "Inputs & actions",
    color: "var(--ds-purple-700)",
    description: "A keyboard-friendly month grid where a range rides on a rail of light, or a strip of days with the day's agenda.",
    name: "Calendar",
    preview: "calendar",
    slug: "calendar",
    source: "src/components/ui/calendar.tsx",
    usage: "Use for scheduling, date filters, reporting windows, and time-bounded workflows.",
    whenToUse: "Use when dates are a primary part of a form or query.",
  },
  {
    api: ["value: number", "sentence: ReactNode", "segments: { label, value, color?, emphasis? }[]", "lede?, kicker?, bracketLabel?, note?", "SentenceCards: items, total"],
    category: "Charts",
    color: "var(--ds-red-700)",
    description: "One number said as a sentence, with a proportional hairline bar and sentence cards under it.",
    name: "SentenceStat",
    preview: "chart-sentence",
    slug: "sentence-stat",
    source: "src/components/ui/charts/sentence-stat.tsx",
    usage: "Lead with the number people should remember, then let the bar and the cards carry the context. The emphasised segments get colour; the rest stay grey.",
    whenToUse: "Use when one figure is the story and everything else supports it.",
  },
  {
    api: ["groups: { label, value, color?, code?, emphasis?, section? }[]", "tiles?: number (100)", "unitLabel?: string", "ShareWaffle: value, total, color, text"],
    category: "Charts",
    color: "var(--ds-green-700)",
    description: "A hundred big rounded tiles, each one per cent, that always add up; legend rows light their tiles.",
    name: "TileWaffle",
    preview: "chart-waffle",
    slug: "tile-waffle",
    source: "src/components/ui/charts/tile-waffle.tsx",
    usage: "Use for parts of a whole people should count, not read off an axis. Groups under half a tile get none, and the note says so.",
    whenToUse: "Use for a share between about 1% and 99% that should feel countable.",
  },
  {
    api: ["layers: { label, value, color, code? }[] (bottom up)", "total: number", "mark?: { value, label }", "children: the copy beside the glass", "VesselShelf: items, total"],
    category: "Charts",
    color: "var(--ds-orange-700)",
    description: "A measuring glass that fills to a share in layers, with a dashed mark for a second level.",
    name: "VesselFill",
    preview: "chart-vessel",
    slug: "vessel-fill",
    source: "src/components/ui/charts/vessel-fill.tsx",
    usage: "Use for one share made of a few layers. The liquid rises and settles once; under reduced motion it is simply full.",
    whenToUse: "Use when a share reads best as how full something is.",
  },
  {
    api: ["items?: { label, value, color?, code?, short?, href?, hatched? }[]", "groups?: { label, items, emphasis? }[]", "height?: (width) => number"],
    category: "Charts",
    color: "var(--ds-teal-700)",
    description: "A squarified treemap with soft corners, optional groups and hatched rooms for the unknown.",
    name: "SoftTreemap",
    preview: "chart-treemap",
    slug: "soft-treemap",
    source: "src/components/ui/charts/soft-treemap.tsx",
    usage: "Use for many parts of a whole where area is enough. Rooms too small to label are named in the legend and the table.",
    whenToUse: "Use when there are more parts than a bar can label.",
  },
  {
    api: ["root: ChartNode (id, label, value, color?, href?, children?)", "columns?: string[]", "minBand?: number (2 px)"],
    category: "Charts",
    color: "var(--ds-green-700)",
    description: "A river from the whole to its kinds, drawn left to right; hover a kind to light its whole path.",
    name: "FlowRiver",
    preview: "chart-river",
    slug: "flow-river",
    source: "src/components/ui/charts/flow-river.tsx",
    usage: "Use for a tree two or three levels deep. Thin bands are drawn at 2 px and the note says so.",
    whenToUse: "Use when the path from the whole to each kind matters.",
  },
  {
    api: ["root: ChartNode", "openIds?: string[] (leaves to open up)", "centre?, openCentre?: { value, label }", "trueLabel?, openLabel?"],
    category: "Charts",
    color: "var(--ds-amber-700)",
    description: "Concentric rings that sweep in like a clock hand and can open up their small slices.",
    name: "RingClock",
    preview: "chart-rings",
    slug: "ring-clock",
    source: "src/components/ui/charts/ring-clock.tsx",
    usage: "The toggle magnifies the chosen leaves and says the arcs are no longer to scale; the list beside it keeps the exact numbers.",
    whenToUse: "Use when small slices matter as much as the big one.",
  },
  {
    api: ["groups: { label, value, color?, kind?: colour | plain | faint | outline }[]", "perMark?: number | 'auto'", "glyph?: 'bird' | 'dot' | (ctx, size, flap) => void"],
    category: "Charts",
    color: "var(--ds-sky-700)",
    description: "A count as a flock: one mark per N items flies in and lines up in rows by group.",
    name: "FlockShare",
    preview: "chart-flock",
    slug: "flock-share",
    source: "src/components/ui/charts/flock-share.tsx",
    usage: "Each mark stands for a round number of items and the key says so; exact counts stay in the rows and the table. The flock stops moving once it has lined up.",
    whenToUse: "Use for a count that should feel like a crowd.",
  },
  {
    api: ["steps: { label, value, code?, color?, href? }[]", "off?: { label, value, color? }[]", "height?: number"],
    category: "Charts",
    color: "var(--ds-slate-700)",
    description: "Ordered steps on a log scale as a staircase, with ×/÷ ratios on the risers.",
    name: "LogSteps",
    preview: "chart-steps",
    slug: "log-steps",
    source: "src/components/ui/charts/log-steps.tsx",
    usage: "Use when values fall by orders of magnitude from one step to the next; the ratios say how far each step drops.",
    whenToUse: "Use for funnels and ordered scales with huge differences.",
  },
  {
    api: ["groups: { key, label, count, color?, code?, href?, items }[]", "items: { title, subtitle?, href?, image?, credit? }[]", "id: string", "intro?: ReactNode"],
    category: "Charts",
    color: "var(--ds-pink-700)",
    description: "Named examples with their pictures, grouped by kind, with the count of each group.",
    name: "MediaGroups",
    preview: "chart-media",
    slug: "media-groups",
    source: "src/components/ui/charts/media-groups.tsx",
    usage: "Use to give a count faces. Items without a picture get a neutral tile with initials; credits sit under each photo.",
    whenToUse: "Use when a few real examples make a number concrete.",
  },
  {
    api: ["parts: { id, label, value, color?, code?, href? }[]", "focus: { partId, parts }", "aside?: { partId, title, items }", "FieldNotesCurve: bins, marks, band?, format"],
    category: "Charts",
    color: "var(--ds-red-700)",
    description: "Charts that annotate themselves: hairline ink draws in, the part that matters is circled and opened up.",
    name: "FieldNotes",
    preview: "chart-notes",
    slug: "field-notes",
    source: "src/components/ui/charts/field-notes.tsx",
    usage: "Use where a chart needs a guide: one part magnified, a side note pointed at, a band shaded with its share.",
    whenToUse: "Use for the one chart on a page that should explain itself.",
  },
] as const satisfies readonly ComponentDoc[];

export function getComponentDoc(slug: string) {
  return componentDocs.find((component) => component.slug === slug);
}
