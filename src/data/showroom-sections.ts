import type { CatalogLayoutProfile } from "@/config/catalog-layout";

/**
 * The single-page showroom at `/`, in reading order. One list drives the page, the section nav (with
 * scroll-spy), the Ctrl/Cmd K palette and the old-route redirects (src/config/legacy-routes.ts), so a section
 * is added, renamed or moved here and nowhere else. Every `id` is an anchor on `/` and must be unique across
 * groups and sections.
 */
export type ShowroomSection = {
  componentId: string;
  id: string;
  layout: CatalogLayoutProfile;
  /** Short name in the section nav and the palette. */
  label: string;
  summary: string;
  title: string;
};

export type ShowroomGroup = {
  id: string;
  label: string;
  number: string;
  sections: readonly ShowroomSection[];
  summary: string;
  title: string;
};

export const showroomGroups = [
  {
    id: "foundation",
    label: "Foundation",
    number: "01",
    title: "Tokens and theme",
    summary: "The base layer every component stands on: colour families, the theme switch and the settings a product changes first.",
    sections: [
      { id: "tokens", componentId: "S-01", label: "Colour tokens", layout: "wide", title: "Geist token shelf", summary: "A white and black foundation, low-contrast borders, and colour only when status needs a signal." },
      { id: "theme", componentId: "S-02", label: "Theme and config", layout: "wide", title: "Theme and config", summary: "Template-level configuration for density, radius, accent, and preview behaviour." },
    ],
  },
  {
    id: "type",
    label: "Type",
    number: "02",
    title: "Type and signals",
    summary: "One sans type scale, and colour that rides on small signals instead of on the words.",
    sections: [
      { id: "typography", componentId: "S-03", label: "Type scale", layout: "wide", title: "Type scale, scores and palette", summary: "The central type scale, score signals where colour sits on the dot, and the categorical chart palette." },
    ],
  },
  {
    id: "surfaces",
    label: "Surfaces and frost",
    number: "03",
    title: "Surfaces and frost",
    summary: "Depth through light and frost: opaque surfaces for controls, frosted ones for content, and pictures in a frame.",
    sections: [
      { id: "frost", componentId: "S-04", label: "Frost and light", layout: "wide", title: "Frosted surfaces, halo, leaks", summary: "Frost for content, a halo for text that sits on the page, and colour only as light around the glass." },
      { id: "media", componentId: "S-05", label: "Media frames", layout: "media", title: "Pictures in their own light", summary: "Nothing is written on the picture. Its own colours glow behind it, and the caption shows them as dots of light." },
    ],
  },
  {
    id: "buttons",
    label: "Buttons and menus",
    number: "04",
    title: "Buttons, menus and commands",
    summary: "Everything people click to act or to move: actions, alerts, overlays, nested menus and the command layer.",
    sections: [
      { id: "actions", componentId: "S-06", label: "Buttons", layout: "wide", title: "Button, badge, toolbar", summary: "Fast scanning on compact surfaces: icon, short label, and status signal." },
      { id: "menus", componentId: "S-07", label: "Menus", layout: "wide", title: "Recursive menu and lists", summary: "The same data shape for sidebars, content trees, and nested information structures." },
      { id: "command", componentId: "S-08", label: "Command menu", layout: "wide", title: "Command menu", summary: "A searchable command layer for navigation, runtime records, and global actions." },
    ],
  },
  {
    id: "forms",
    label: "Forms",
    number: "05",
    title: "Forms and controls",
    summary: "Inputs with validation, small controls for settings, and file intake.",
    sections: [
      { id: "form-system", componentId: "S-09", label: "Form system", layout: "wide", title: "Form system", summary: "Inputs, selects, validation, toggles, and form actions for create and edit flows." },
      { id: "controls", componentId: "S-10", label: "Controls", layout: "wide", title: "Controls, search and placeholders", summary: "Toggles, segmented controls, search with live results, pagination, calendars, logo avatars and state placeholders." },
      { id: "uploads", componentId: "S-11", label: "Uploads", layout: "full", title: "File upload", summary: "A compact dropzone, queue, and import summary for dashboards and admin flows." },
    ],
  },
  {
    id: "tables",
    label: "Tables",
    number: "06",
    title: "Tables and workflows",
    summary: "Dense records people scan, filter and sort, and the detail views that open from them.",
    sections: [
      { id: "data-tables", componentId: "S-12", label: "Tables", layout: "full", title: "Table showcase", summary: "A compact table system with filters and sortable column headers." },
      { id: "workflows", componentId: "S-13", label: "Workflows", layout: "full", title: "Table and detail workflows", summary: "Composition patterns that connect tables, actions, details, states, and follow-up panels." },
    ],
  },
  {
    id: "cards",
    label: "Cards",
    number: "07",
    title: "Cards",
    summary: "One card skeleton, with tone, density and depth set separately.",
    sections: [
      { id: "card-system", componentId: "S-14", label: "Card system", layout: "default", title: "Card system", summary: "The same card skeleton, with tone, density, and depth controlled separately." },
    ],
  },
  {
    id: "charts",
    label: "Charts",
    number: "08",
    title: "Charts",
    summary: "Recharts for exact values, dot charts for totals people should feel, and story charts that say one thing clearly and keep the exact numbers a click away.",
    sections: [
      { id: "graphs", componentId: "S-15", label: "Charts", layout: "wide", title: "Graph and chart system", summary: "Crisp SVG, composable React primitives, and CSS-variable theming." },
      { id: "dot-charts", componentId: "S-16", label: "Dot charts", layout: "wide", title: "Dot charts", summary: "Fewer, bigger dots: each one stands for a round number of items, and the legend keeps the exact counts." },
      { id: "story-charts", componentId: "S-17", label: "Sentences and shares", layout: "wide", title: "Sentences, tiles and vessels", summary: "One number said as a sentence, a hundred tiles that add up to exactly 100, and a glass that fills to the share." },
      { id: "part-charts", componentId: "S-18", label: "Parts of a whole", layout: "wide", title: "Treemaps, rivers and rings", summary: "How a whole splits into groups and kinds: soft rooms by area, a river that branches left to right, and rings that open up." },
      { id: "crowd-charts", componentId: "S-19", label: "Crowds, steps and faces", layout: "wide", title: "Flocks, steps and faces", summary: "A count as a flock that lines up, a log staircase that says how much each step shrinks, and named examples with their pictures." },
      { id: "field-notes", componentId: "S-20", label: "Field notes", layout: "wide", title: "Field notes", summary: "Charts that annotate themselves: lines draw in, the slice that matters is circled and opened up, and the notes say why." },
    ],
  },
  {
    id: "motion",
    label: "Motion",
    number: "09",
    title: "Motion",
    summary: "Calm, optional movement on springs. Everything here has a still path under reduced motion.",
    sections: [
      { id: "animation", componentId: "S-21", label: "Animation", layout: "wide", title: "The accent, in motion", summary: "Micro-animations where a single coloured dot carries every change. Hover or click any tile to replay." },
      { id: "motion-lab", componentId: "S-22", label: "Motion lab", layout: "wide", title: "The dot, unleashed", summary: "Eighteen physics-driven micro-animations. Dots stay ink-black at rest and light up only where the pointer touches them." },
    ],
  },
  {
    id: "atmosphere",
    label: "Atmosphere",
    number: "10",
    title: "Living background",
    summary: "Creatures that live behind the page, under frosted content. Off unless a product turns it on; here the sea wakes up while this part of the page is on screen.",
    sections: [
      { id: "living", componentId: "S-23", label: "Living background", layout: "wide", title: "Creatures behind the page", summary: "Dot pixel art in page space, one pack at a time, measured over the densest frame." },
    ],
  },
  {
    id: "patterns",
    label: "Patterns",
    number: "11",
    title: "Patterns",
    summary: "Finished pieces in the same language, and the runtime surfaces a live product needs.",
    sections: [
      { id: "contact", componentId: "S-24", label: "Contact and CTA", layout: "wide", title: "Contact card and magnetic action", summary: "Small, finished pieces: frosted, neutral text, colour as light." },
      { id: "states", componentId: "S-25", label: "States", layout: "default", title: "Empty, loading and error", summary: "Neutral state surfaces with small signal dots instead of coloured panels." },
      { id: "auth", componentId: "S-26", label: "Auth", layout: "wide", title: "Auth shell", summary: "A compact authentication and permission surface that can become sign-in, invite, or role review." },
      { id: "jobs", componentId: "S-27", label: "Jobs", layout: "wide", title: "Pull and worker jobs", summary: "Scheduled sync, queues, retry windows, and manual triggers." },
      { id: "realtime", componentId: "S-28", label: "Realtime", layout: "full", title: "Realtime stream", summary: "A feed pattern for SSE, WebSocket, broadcast channels, and local event previews." },
      { id: "settings", componentId: "S-29", label: "Settings", layout: "wide", title: "Settings and config", summary: "Toggle rows, summary cards, and environment-aware config slots." },
      { id: "blueprint", componentId: "S-30", label: "Blueprint", layout: "wide", title: "Extensible runtime blueprint", summary: "Adapter slots for API, push, pull, triggers, realtime, and future TCP / UDP transports." },
    ],
  },
  {
    id: "templates",
    label: "Templates",
    number: "12",
    title: "Templates and examples",
    summary: "Whole screens composed from the pieces above, the reference for each primitive, and how to start a product from here.",
    sections: [
      { id: "page-templates", componentId: "S-31", label: "Page templates", layout: "wide", title: "Starter page templates", summary: "Ready-made page patterns for dashboards, detail views, editors, and analytics screens." },
      { id: "examples", componentId: "S-32", label: "Examples", layout: "full", title: "Composed product screens", summary: "Dashboard, admin, realtime and workflow screens. The records are scenario data, not claims." },
      { id: "usage", componentId: "S-33", label: "Usage notes", layout: "wide", title: "Usage notes and props", summary: "Documentation blocks for when to use, what to avoid, props, and code previews." },
      { id: "reference", componentId: "S-34", label: "Component reference", layout: "wide", title: "Component reference", summary: "Every reusable primitive with a live preview, its main props, and where its source lives." },
      { id: "start", componentId: "S-35", label: "Start a product", layout: "wide", title: "Start a product from this template", summary: "Where code belongs, and the few files to delete so the showroom leaves with nothing left behind." },
    ],
  },
] as const satisfies readonly ShowroomGroup[];

export type ShowroomGroupId = (typeof showroomGroups)[number]["id"];
export type ShowroomSectionId = (typeof showroomGroups)[number]["sections"][number]["id"];

/** Every anchor on the page, groups and sections, in reading order. */
export const showroomAnchors: readonly string[] = showroomGroups.flatMap((group) => [
  group.id,
  ...group.sections.map((section) => section.id),
]);

export function findShowroomSection(id: string) {
  for (const group of showroomGroups) {
    if (group.id === id) return { group, section: undefined };
    const section = group.sections.find((item) => item.id === id);
    if (section) return { group, section };
  }
  return undefined;
}
