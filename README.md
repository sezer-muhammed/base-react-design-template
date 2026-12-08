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
3. **Depth through light and frost, not shadows.** Elevation is expressed by subtle inset highlights, hairline borders, layered backgrounds and frosted glass — not large drop shadows. Content sits on frost; whatever lives behind the page turns soft under it.
4. **Colour as light.** Colour reaches the page only as light: a signal dot, a glow, a light leak around a card, the creatures of a living background. Text stays neutral, on frost or under a halo.

### Token system

All colors are referenced via CSS custom properties named `--ds-{color}-{step}`. Values are stored as raw HSL tuples (`--ds-{color}-{step}-value`) and resolved through `hsla()` — this makes alpha variants trivially composable.

**Color ramps available:** gray (100–1000), blue, red, amber, green, teal, purple, pink.

**Background slots:**
- `--ds-background-100` — elevated surface (white in light, near-black in dark)
- `--ds-background-200` — page/sunken surface (off-white in light, true black in dark)

**Alpha gray series** (`--ds-gray-alpha-100` through `--ds-gray-alpha-1000`): transparent grays for borders, overlays, and hover states that work on any background.

**Focus ring:** `--ds-focus-ring` — a two-layer outline (background gap + blue accent) applied via `focus-visible`.

Dark mode follows `@media (prefers-color-scheme: dark)` by default. `data-theme` on `<html>` overrides the OS: `data-theme="dark"` forces dark, `data-theme="light"` forces light, and no attribute follows the system. Only the HSL values are overridden; all semantic tokens resolve automatically, and the `dark:` variant in markup means the same thing (OS or `data-theme`).

### Theme

`ThemeToggle` (`components/ui/theme-toggle.tsx`) sits in the sidebar and the compact header. It is a moon button with `aria-pressed`; the moon fills in while dark is on. The choice lives on `<html data-theme>` and in `localStorage` (wrapped in `try/catch`, so blocked storage just means "this page only"); with no choice made the OS decides. `THEME_SCRIPT` from `lib/theme.ts` runs inline in `<head>` (see `app/layout.tsx`) and restores a stored choice before the first paint, so a reload never flashes the other theme. `subscribeTheme` follows changes from the toggle, other tabs and the OS.

### Print

`globals.css` ships a `@media print` block that drops elevation/shadows, compacts type ~11%, prevents cards from splitting across pages, keeps progress fills colored, and lets constrained content use the full printable width — so any report-style page prints cleanly with no extra work.

### Page containers

Beyond the fixed catalog widths, three fluid container utilities are available with a clamp-based gutter: `.site-shell` (standard pages), `.site-shell-wide`, and `.site-header-shell` (wider dashboards and headers).

### Page background

The page colour sits on `<html>` and `<body>` stays transparent, with no pattern on it. That leaves room for a layer between the page colour and the content: the living background below, or anything a product wants to put behind its pages.

### Frost and light

| Utility | Use |
|---|---|
| `.frost` | Frosted surface: translucent page colour, `backdrop-filter: blur(14px) saturate(2)`. For content over a living background or a picture. `Surface`, `Card` and `DataPanel` take `tone="frost"`. |
| `.frost-bar` | Nearly opaque frost for sticky bars and navigation, which have page content scrolling under them. |
| `.frost-ground` + `.frost-hug` | Text halo for text that sits straight on the page (intros, headings between cards): a feathered blur with a veil of the page colour, hugging the words. Invisible on an empty page. `.frost-flush` keeps it to the block for full-width bands. |
| `.light-leak` | Coloured light from behind a surface, hues in `--c1` / `--c2` (HSL tuples such as `var(--ds-teal-700-value)`). Cut away behind the surface, so it never tints the text. |
| `.lift` | A 4 px hover lift on the `--spring` curve; off with reduced motion and on touch screens. |

The tokens behind them (`--frost-alpha`, `--frost-blur`, `--frost-saturate`, `--frost-bar-alpha`, `--halo-veil`) have light and dark values and were set by measured contrast, not taste: with every creature of a pack gathered right behind the text, body text keeps at least 5.6:1 (see "Living background" for the numbers). Re-measure if you lower them. Without `backdrop-filter`, or with `prefers-reduced-transparency: reduce`, frost falls back to opaque surfaces.

Two rules keep frost working:
- Frost for content, a halo for text that sits on the page. Controls, menus and dialogs stay opaque.
- Do not fade a wrapper that holds frost with an opacity animation: the blur only sees what is inside the fading group. `.reveal` and `.stagger` already skip such wrappers and animate their children instead.

### Living background

Creatures that live on the page, behind the content: dot pixel art (every pixel a round dot, the dot's size its shading) drawn by a small, dependency-free engine in `src/components/living-background/`. **Off by default.**

- **Turn it on:** set `appearanceConfig.livingBackground` in `src/config/site.ts` to `"sea"` or `"sky"`, or build with `NEXT_PUBLIC_LIVING_BACKGROUND=sea|sky`. `LivingBackground` in `app/layout.tsx` does the rest. A page can ask for another pack, or none, with `livingBackgroundOverride.request(pack | null)` (the `/atmosphere` picker does).
- **Packs:** `packs/sea` (sharks on a towed spine that hunt the pointer and now and then circle it in a frenzy; crabs that scuttle and raise their claws at a shark) and `packs/sky` (a murmuration where each bird follows its seven nearest neighbours; a hawk that soars, stoops at the pointer and casts a shadow that shows its height). Each pack is one folder and one line in `packs.ts`, loaded on demand; delete what a product does not use.
- **Engine:** one canvas per creature placed in page coordinates (the browser scrolls them with the content; a frame repaints only the squares creatures are in, so frost re-blurs only where something moves), pointer in page space, pixel ratio capped at 2, creatures far from the screen not drawn, loop stopped in a hidden tab, one still frame with reduced motion, day look (flat dots and shadows) and night look (dots lit from within) from the theme, full cleanup on unmount, and a frame budget (4 ms by default) that steps quality down if script time stays over it.
- **Write a pack:** implement `Pack` from `engine/types.ts` (`creatures`, `resize`, `step`, `setLook`, optionally `gather`). Each `Creature` reports its centre, a `reach` no dot ever exceeds, a `z` order and `draw(ctx)` in page px. `spriteLayers` and `DotBatch` in `engine/dots.ts` give you dot sprites and batched day/night drawing.

Measured on an Apple M5 in headless Chrome, `/atmosphere`, every creature of the pack gathered right behind the text. Each number is the contrast with the worst background pixel within 2 px of the glyphs, the lower of 1440 and 390 px wide; the empty page is in brackets. WCAG AA asks 4.5:1 for body text.

| Text | Sea, light | Sea, dark | Sky, light | Sky, dark |
|---|---|---|---|---|
| Body text on a frosted card | 7.25 (8.38) | 5.62 (7.75) | 7.30 (8.38) | 6.53 (7.75) |
| Body text under the halo | 6.55 (8.10) | 5.75 (8.13) | 6.24 (8.10) | 6.60 (8.13) |
| Headings under the halo | 11.23 (17.18) | 7.02 (17.94) | 10.83 (17.18) | 10.82 (17.94) |

Script cost per frame at 60 fps (simulate 1/60 s + paint), same machine, three 10-second runs with the pointer moving, pixel ratio 2: sea 0.3–1.4 ms (9–11 creatures), sky 0.8–2.2 ms (23–41 creatures), light or dark, 1440 or 390 px wide. Every run stayed under the 4 ms budget and quality never stepped down; in the run where Chrome delivered frames at full rate, the page held 60 fps in all eight cases. `/atmosphere` shows the live numbers.

### Surface model

Four surface tones encode elevation:

| Tone | When to use | CSS |
|---|---|---|
| `raised` (default) | Cards, panels, dialogs | `depth-surface` + `background-100` |
| `flat` | Inline sections, sidebars | `background-100`, no elevation |
| `frost` | Content over a living background or a picture | `.frost` + `depth-surface` |
| `sunken` | Code blocks, inset areas, inner wells | `background-200` + inset shadow |

The `.depth-surface` utility class (defined in `globals.css`) layers three effects: an inset top highlight, an inset bottom shadow, a faint drop shadow, and a `::after` pseudo-element adding a 1 px inner border. This gives raised surfaces a subtle 3D quality without explicit box-shadow tokens.

### Glass effects

Two components implement a frosted-glass aesthetic for use on colored or image backgrounds:

- **`GlassTag`** — a small label with `backdrop-blur-xl`, `backdrop-saturate-200`, white border, inset highlights, and a decorative light streak via `::after`.
- **`StatusSignal` with `variant="glass"`** — the same treatment applied to a status pill with a colored dot.

These liquid-glass chips are a deliberate accent for coloured or image backgrounds. Frost (above) is the calmer, system-wide glass for content over a living background.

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
| `ThemeToggle` | `components/ui/theme-toggle.tsx` | Light/dark choice over the OS default; `aria-pressed`, stored in `localStorage` |
| `Magnetic` | `components/ui/magnetic.tsx` | Wraps the one call to action that leans toward the pointer and springs back (`strength`) |
| `ContactCard` | `components/ui/contact-card.tsx` | Frosted invitation: `email` to click or copy, `place` and `timeZone` for the local time, `title`, `actionLabel` |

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
| `DotField` | `components/ui/dot-charts.tsx` | A total as a few hundred dots coloured by group (`groups: { label, count, color? }[]`; no colour = soft muted fill, "not known"). `perDot` (default `"auto"`: a round unit for ~500 dots, ~260 on phones, split by largest remainder), `motion="liquid"` (pour in, one slow drift, same-colour dots merge like drops, pointer parts them; paused off screen and in a hidden tab) or `"still"`; reduced motion is always still |
| `DotHistogram` | `components/ui/dot-charts.tsx` | Counts over a log scale as stacks of dots, one dot ≈ N items (`perDot` or picked from `maxStack`), with named `marks`; bins from `logBins()`; `motion="liquid"` pours the dots in |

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
| `THEME_SCRIPT`, `currentTheme`, `setTheme`, `subscribeTheme` | `lib/theme.ts` | Light/dark choice, restored before first paint |
| `logBins`, `dotUnit`, `dotsFor`, `allocateDots`, `fieldGrid`, `neckAmount`, `logTicks`, `dotGrid` | `lib/dot-scale.ts` | Scales for dot charts: round units, largest-remainder dots per group, the waffle grid, metaball merging |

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
| `/atmosphere` | Frost, halo and light leaks over the living background (`?pack=sea|sky|off`), theme toggle, live frame cost and a contrast check, contact card, magnetic CTA, dot charts |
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
    living-background/  ← Engine + packs (sea, sky) for creatures behind the page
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
- **Turn on a living background** — set `appearanceConfig.livingBackground` in `src/config/site.ts`; put content on `tone="frost"` surfaces and give text that sits on the page `.frost-ground .frost-hug`; then measure contrast over the creatures on `/atmosphere`.
- **Add a design token** — declare the HSL value tuple in `:root` in `globals.css`, then add the resolved `hsla()` alias below the existing aliases. Dark-mode override goes in the `@media (prefers-color-scheme: dark)` block.
