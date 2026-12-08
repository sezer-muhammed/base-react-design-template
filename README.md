# Base System Template

A compact, extensible Next.js starter for dashboards, content systems, and operational web apps. Built on a Geist-inspired design language with a strict design-token system, a layered surface model, and typed server adapter slots.

---

## Purpose

Most starters give you a blank page or an overwhelming kitchen-sink. This template sits in between: it ships with a fully realised design system and direct component catalog pages so you can immediately see every primitive in context, then delete what you don't need and extend from a clean foundation.

The component pages, such as `/buttons`, `/forms`, `/tables`, `/templates`, and `/charts`, act as a living inventory - they stay in the repo so future contributors can inspect every variant at a glance before reaching for something new.

---

## Tech stack

| Layer | Choice | Version |
|---|---|---|
| Framework | Next.js (App Router) | 16.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS v4 | 4.x |
| Variant API | class-variance-authority (CVA) | 0.7 |
| Primitives | Radix UI (Avatar, Dialog, Popover, Toast, Slot) | latest |
| Icons | Lucide React | 1.x |
| Charts | Recharts | 3.x |
| Motion | Framer Motion (hero + interactive moments); CSS `animation-timeline: view()` for section scroll-reveals | 12.x |
| Font | Geist Sans + Geist Mono (Next.js built-in) | — |

---

## Design language

### Philosophy

The system follows three rules:

1. **Neutral first.** The base palette is white and black. Text is always neutral (black/white); color appears only as a *signal* — a small `StatusSignal` dot, a progress fill, or a border — never as colored text or a colored box, and never for decoration. A safety-net rule in `globals.css` folds any colored text utility (`text-blue-*`, `text-green-*`, …) back to neutral so the rule holds even in imported markup.
2. **Compact density.** UI targets information-rich screens. Default body text is 13 px, captions are 12 px sans, section headers are 18 px semibold. Nothing is padded generously by default.
3. **Depth through light, not shadows.** Elevation is expressed by subtle inset highlights, hairline borders, and layered backgrounds — not large drop shadows.

### Token system

All colors are referenced via CSS custom properties named `--ds-{color}-{step}`. Values are stored as raw HSL tuples (`--ds-{color}-{step}-value`) and resolved through `hsla()` — this makes alpha variants trivially composable.

**Color ramps available:** gray (100–1000), blue, red, amber, green, teal, purple, pink.

**Background slots:**
- `--ds-background-100` — elevated surface (white in light, near-black in dark)
- `--ds-background-200` — page/sunken surface (off-white in light, true black in dark)

**Alpha gray series** (`--ds-gray-alpha-100` through `--ds-gray-alpha-1000`): transparent grays for borders, overlays, and hover states that work on any background.

**Focus ring:** `--ds-focus-ring` — a two-layer outline (background gap + blue accent) applied via `focus-visible`.

Dark mode follows `@media (prefers-color-scheme: dark)` by default — no class toggle required. To let users override the OS setting, set `data-theme` on `<html>`: `data-theme="dark"` forces dark, `data-theme="light"` forces light, and no attribute follows the system. Only the HSL values are overridden; all semantic tokens resolve automatically.

### Print

`globals.css` ships a `@media print` block that drops elevation/shadows, compacts type ~11%, prevents cards from splitting across pages, keeps progress fills colored, and lets constrained content use the full printable width — so any report-style page prints cleanly with no extra work.

### Page containers

Beyond the fixed catalog widths, three fluid container utilities are available with a clamp-based gutter: `.site-shell` (standard pages), `.site-shell-wide`, and `.site-header-shell` (wider dashboards and headers).

### Page background

The `<body>` renders a 72 px grid pattern using two overlaid CSS `linear-gradient` layers, softened by a radial gradient at the top. The grid line color is `--page-grid-line` (very subtle in both light and dark). This gives pages an architectural feel without requiring any extra components.

### Surface model

Three surface tones encode elevation:

| Tone | When to use | CSS |
|---|---|---|
| `raised` (default) | Cards, panels, dialogs | `depth-surface` + `background-100` |
| `flat` | Inline sections, sidebars | `background-100`, no elevation |
| `sunken` | Code blocks, inset areas, inner wells | `background-200` + inset shadow |

The `.depth-surface` utility class (defined in `globals.css`) layers three effects: an inset top highlight, an inset bottom shadow, a faint drop shadow, and a `::after` pseudo-element adding a 1 px inner border. This gives raised surfaces a subtle 3D quality without explicit box-shadow tokens.

### Glass effects

Two components implement a frosted-glass aesthetic for use on colored or image backgrounds:

- **`GlassTag`** — a small label with `backdrop-blur-xl`, `backdrop-saturate-200`, white border, inset highlights, and a decorative light streak via `::after`.
- **`StatusSignal` with `variant="glass"`** — the same treatment applied to a status pill with a colored dot.

These are intentionally the only components using glass — it's a deliberate accent, not a system-wide style.

### Typography conventions

| Use | Size | Weight | Font |
|---|---|---|---|
| Section heading | 18 px | 600 | Geist Sans |
| Body / table cells | 13 px | 400–500 | Geist Sans |
| Captions / metric labels | 12 px | 400 | Geist Sans, sentence case |
| Numbers, IDs, timestamps | 12–13 px | 400–500 | Geist Sans, `tabular-nums` |
| Inline code in prose | 12 px | 400 | `<code>` (browser mono default) |

The product type scale lives in `src/components/ui/typography.tsx` and is sans-only.

### Catalog-only section labels

**Mono section labels are catalog chrome; product pages and UI primitives never render them.**

The small mono, uppercase labels you see in the catalog ("S-01 · 01 / Foundation", "Color tokens", component-ID badges) exist only to name the sections of this template's own showroom and docs. They are documentation, not product UI:

- They come from `src/components/catalog/catalog-label.tsx` (`CatalogLabel`, `CatalogSectionHeader`, `CatalogPanel`), which only catalog code uses: `src/app/(catalog)`, `src/app/components`, `src/app/showroom`, `src/components/{catalog,showroom,docs}`. Token names and code samples inside the catalog may stay mono.
- Product-facing code (`/`, `/overview`, `/examples`, the site shell in `components/layout`, `components/marketing`, `components/examples`, `src/features`) and the primitives in `components/ui` do not render mono section labels. `SectionHeader` and `DataPanel` have no eyebrow prop. If a section genuinely needs a small heading, use sans text from `typography.tsx`, no mono and no forced uppercase; usually the title alone is enough.
- `npm run lint` enforces it: in product-facing paths, a `font-mono` or `uppercase` class, `textTransform: "uppercase"`, or an import from `components/catalog` is an error (see `eslint.config.mjs`). The only exception is `LiveTrainingTerminal`, whose log output is a terminal.

---

## Component inventory

### Layout

| Component | Path | Notes |
|---|---|---|
| `SiteShell` | `components/layout/site-shell.tsx` | Root wrapper: header + main + footer |
| `SiteHeader` | `components/layout/site-header.tsx` | Top nav with logo, links, and actions |
| `SiteFooter` | `components/layout/site-footer.tsx` | Minimal footer |

### Primitives

| Component | Path | Variants / props |
|---|---|---|
| `Button` | `components/ui/button.tsx` | `variant`: primary, secondary, ghost · `size`: md, sm · `icon` prop for Lucide icons |
| `ButtonLink` | `components/ui/button.tsx` | Same API as Button, renders `<a>` |
| `Badge` | `components/ui/badge.tsx` | Small inline label |
| `Card` + `CardHeader` + `CardTitle` + `CardDescription` + `CardFooter` | `components/ui/card.tsx` | Shadcn-style card slots |
| `Surface` | `components/ui/surface.tsx` | `tone`: flat, raised, sunken |
| `SectionHeader` | `components/ui/surface.tsx` | Paired with Surface; accepts `title`, `summary`, `action` (no eyebrow: mono section labels are catalog-only) |

### Data display

| Component | Path | Notes |
|---|---|---|
| `DataTable` | `components/ui/data-table.tsx` | Generic typed table; column definitions via `TableColumn<T>[]`. Optional `onRowClick` and `cellHeight` |
| `RecordTable` | `components/ui/record-table.tsx` | Richer table with status, actions per row; `RecordTableColumn<T>[]`. `density="roomy"` for reading-heavy tables |
| `RecordCard` | `components/ui/record-card.tsx` | Compact card for a single record with a status signal |
| `DataPanel` | `components/ui/data-panel.tsx` | Key-value grid for metadata or stats |
| `ProgressCell` | `components/ui/progress-cell.tsx` | Inline progress bar for table cells; NaN-safe, clamps 0–100, renders `—` for missing values |
| `ToggleCell` | `components/ui/toggle-cell.tsx` | Boolean toggle for table cells |
| `CompanyLogo` | `components/ui/company-logo.tsx` | Logo avatar with initials fallback; vendor-neutral via `src` or `resolveSrc(domain)` |

### Form controls

| Component | Path | Variants / props |
|---|---|---|
| `Toggle` | `components/ui/toggle.tsx` | Neutral-first switch (`checked`, `onChange`, `label`) |
| `Segmented` | `components/ui/toggle.tsx` | Segmented control for small enumerations |
| `PreferenceRow` | `components/ui/toggle.tsx` | Settings row: title + hint + control slot |
| `SearchInput` | `components/ui/search-input.tsx` | Icon-left search box; controlled (`value`/`onChange`) or uncontrolled (`onSubmit`) |

### Typography

| Export | Path | Notes |
|---|---|---|
| `text` | `components/ui/typography.tsx` | Central type scale as composable class strings (`text.pageTitle`, `text.caption`, …); sans-only |

### Status & signals

| Component | Path | Variants |
|---|---|---|
| `StatusSignal` | `components/ui/status-signal.tsx` | dot, inline, pill, cell, glass |
| `GlassTag` | `components/ui/glass-tag.tsx` | tone: light, dark |

### Navigation & menus

| Component | Path | Notes |
|---|---|---|
| `RecursiveMenu` | `components/ui/recursive-menu.tsx` | Nested menu tree from a data array |
| `Pagination` | `components/ui/pagination.tsx` | Windowed page numbers + mobile prev/next; transport-agnostic `onPageChange` |

### Overlays

| Component | Path | Notes |
|---|---|---|
| `DialogFrame` | `components/ui/overlay-frame.tsx` | Radix Dialog wrapper with consistent sizing and animation |
| `DefaultDialogFooter` | `components/ui/overlay-frame.tsx` | Cancel + confirm button row for dialogs |

### Actions & search

| Component | Path | Notes |
|---|---|---|
| `ActionBar` | `components/ui/action-bar.tsx` | Contextual action strip (bulk actions, etc.) |
| `SearchFilterHeader` | `components/ui/search-filter-header.tsx` | Search input + `FilterButton` slot |

### State feedback

| Component | Path | Notes |
|---|---|---|
| `StateBlock` | `components/ui/state-block.tsx` | Catalog gallery tile for showroom state demos (icon, title, message) |
| `EmptyState` | `components/ui/empty-state.tsx` | Drop-in empty / error / loading placeholder for content regions (dashed well, per-variant icon, optional action) |

### Utilities (`src/lib`)

| Export | Path | Notes |
|---|---|---|
| `cn` | `lib/cn.ts` | `clsx` + `tailwind-merge` class combiner |
| `CATEGORICAL_PALETTE`, `categorical`, `CHART_ACCENT`, `AXIS_TICK`, `GRID_STROKE` | `lib/chart-theme.ts` | Shared chart palette + axis/grid tokens for Recharts |
| `getScoreColor`, `getScoreGrade` | `lib/score-colors.ts` | Map a 0–100 score to a signal color (for a dot) and a letter grade |

---

## Pages

### `/` — Interactive system showcase

`src/components/marketing/home-page.tsx`

The full visual entry point: animated hero treatments, platform and runtime shelves, colorful data summaries, a searchable live proof console, progress cells, status signals, records, empty/error states, and direct links into the catalog.

### `/overview` — Factual system overview

`src/components/marketing/system-home-page.tsx`

The architecture-focused product page introduced by the newer iteration. It documents the design language, actual runtime contracts, component documentation, and composed examples without invented product metrics or mock business claims.

### `/components` — Comprehensive component showroom

`src/components/showroom/showroom-page.tsx`

The complete live inventory, including inputs, actions, menus, tables, charts, cards, media, layouts, runtime states, motion, and composed product patterns.

### `/components/docs` — Focused component documentation

`src/components/docs/component-doc-page.tsx`

The component index is driven by `src/data/component-docs.ts`. Every documented primitive has a dedicated route under `/components/[slug]` with a live preview, API notes, usage guidance, and source reference.

### `/examples` — Composed product surfaces

`src/components/examples/example-pages.tsx`

Examples demonstrate how primitives combine into product-level interfaces. Available examples are `/examples/dashboard`, `/examples/admin`, `/examples/realtime`, and `/examples/workflows`. Their data is deterministic scenario data and is clearly presented as illustrative.

### Direct catalog pages

`src/components/showroom/showroom-page.tsx`

Internal design references are split into direct pages:

| Page | What it shows |
|---|---|
| `/foundation` | Full Geist token shelf |
| `/buttons` | Button variants, icon buttons, badges, action bars |
| `/forms` | Inputs, selects, toggles, validation, and form actions |
| `/tables` | DataTable, RecordTable, OperationTable with live sorting |
| `/templates` | Dashboard, detail, editor, and analytics starter pages |
| `/workflows` | Table-to-detail composition patterns and bulk actions |
| `/charts` | Recharts area, bar, line, scatter, matrix, and donut examples |
| `/cards` | Card tones, media cards, and wide data cards |
| `/theme`, `/usage` | Template config controls and component docs patterns |
| `/primitives` | Form controls, search, pagination, type scale, score signals, chart palette, logo avatars, and state placeholders |
| `/auth`, `/jobs`, `/realtime`, `/settings` | Runtime-oriented shelves |

---

## Server architecture

The template is structured so UI stays transport-agnostic. Server-side code lives under `src/server/`:

```
src/server/
  contracts/
    runtime.ts        ← TypeScript interfaces for all adapter types
  adapters/
    README.md         ← Slot descriptions
    api/              ← REST / RPC route handlers
    push/             ← Webhook intake, signed events
    pull/             ← Scheduled sync, cursor pagination
    trigger/          ← Manual, cron, queue triggers
    realtime/         ← SSE, WebSocket, broadcast
```

Each adapter slot maps to a `platformCapabilities` entry in `src/config/capabilities.ts`. Concrete adapters implement the contracts from `runtime.ts` — components never import adapter implementations directly.

### Platform foundation

The template also ships with vendor-neutral primitives for product work:

- `src/server/contracts/platform.ts` — users, organizations, memberships, audit events, and repository interfaces.
- `src/server/access-control.ts` — role-to-permission mapping and authorization errors.
- `src/server/http.ts` — consistent success/error envelopes and request correlation ids.
- `src/server/logger.ts` — structured server logging with request and organization context.
- `src/components/providers/app-providers.tsx` — typed session and permission context boundary.
- `src/app/api/health` and `src/app/api/ready` — deployment health probes.
- `src/features/README.md` — convention for isolatable domain modules.

Read [`docs/architecture.md`](docs/architecture.md) before adding a product feature or provider adapter.

---

## Project structure

```
src/
  app/
    globals.css         ← Design tokens + global utilities
    layout.tsx          ← Root layout (Geist font, metadata)
    page.tsx            ← Interactive system showcase
    overview/page.tsx   ← Factual architecture overview
    components/[slug]   ← One documentation page per component
    components/docs     ← Focused documentation index
    examples/[example]  ← Composed product examples
    (catalog)/
      buttons/page.tsx  - Direct component category routes
      forms/page.tsx
      tables/page.tsx
      templates/page.tsx
      workflows/page.tsx
      charts/page.tsx
    showroom/
      page.tsx          - Full catalog mirror route
  components/
    layout/             ← SiteShell, SiteHeader, SiteFooter
    marketing/          ← HomePage
    docs/               ← Component index, docs pages, and live previews
    examples/           ← Composed dashboard, admin, realtime, and workflow screens
    showroom/           ← Legacy catalog sections
    ui/                 ← All reusable primitives
  config/
    capabilities.ts     ← Platform capability definitions
    site.ts             ← Site name, tagline, framework badges
  data/
    navigation.ts       ← Nav tree data
    component-docs.ts   ← Source-of-truth component documentation registry
    operations.ts       ← Legacy showcase scenario rows
    showroom.ts         ← Token table, card samples, menu data
  lib/
    cn.ts               ← clsx + tailwind-merge helper
  server/
    contracts/
      runtime.ts        ← Adapter contracts
    adapters/           ← Adapter slots (empty, ready to fill)
```

---

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the interactive system showcase, [http://localhost:3000/overview](http://localhost:3000/overview) for the factual architecture overview, and [http://localhost:3000/components](http://localhost:3000/components) for the complete live component showroom. Focused documentation remains at [http://localhost:3000/components/docs](http://localhost:3000/components/docs), composed product surfaces at [http://localhost:3000/examples](http://localhost:3000/examples), and the showroom mirror at [http://localhost:3000/showroom](http://localhost:3000/showroom).

```bash
npm run build   # production build
npm run lint    # ESLint
npm run typecheck # TypeScript validation
npm run check   # lint + typecheck + tests + production build
```

---

## Extending the template

- **Add a new page** — create a route under `src/app/`, wrap its content in `SiteShell`, and use `Surface` + `SectionHeader` for the content structure.
- **Add a new primitive** — create it in `src/components/ui/`, keep all color references on `--ds-*` tokens, and add a demo block to the relevant component page.
- **Add a server adapter** — implement the relevant contract from `src/server/contracts/runtime.ts` and place the file in the matching `src/server/adapters/<slot>/` directory.
- **Add a design token** — declare the HSL value tuple in `:root` in `globals.css`, then add the resolved `hsla()` alias below the existing aliases. Dark-mode override goes in the `@media (prefers-color-scheme: dark)` block.
