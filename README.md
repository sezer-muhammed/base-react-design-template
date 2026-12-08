# Base System Template

A compact, extensible Next.js starter for dashboards, content systems, and operational web apps. Built on a Geist-inspired design language with a strict design-token system, a layered surface model, and typed server adapter slots.

---

## Purpose

Most starters give you a blank page or an overwhelming kitchen-sink. This template sits in between: it ships with a fully realised design system and one long showroom page at `/` so you can see every primitive in context, then delete what you don't need and extend from a clean foundation.

The showroom is a living inventory: tokens, type, surfaces and frost, buttons, forms, tables, cards, charts, motion, the living background, patterns, templates and examples, one after another on a single page. It lives at **https://template.sezer.ai**.

---

## Tech stack

| Layer | Choice | Version |
|---|---|---|
| Framework | Next.js (App Router) | 16.5 |
| Hosting | Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`) | 1.x |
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
4. **Colour as light.** Colour reaches the page only as light: a signal dot, a glow, a light leak around a card, the creatures of a living background. Text stays neutral; frost or a halo appear only where the background would otherwise cost contrast.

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
| `.frost-ground` + `.frost-hug` | Text halo for text that sits straight on the page (intros, headings between cards): a feathered blur with a veil of the page colour, hugging the words. It exists only while a living background is on (`body:has(> .living-background)`); on a plain page nothing is drawn. `.frost-flush` keeps it to the block for full-width bands. |
| `.light-leak` | Coloured light from behind a surface, hues in `--c1` / `--c2` (HSL tuples such as `var(--ds-teal-700-value)`). Cut away behind the surface, so it never tints the text. |
| `.lift` | A 4 px hover lift on the `--spring` curve; off with reduced motion and on touch screens. |

The tokens behind them (`--frost-alpha`, `--frost-blur`, `--frost-saturate`, `--frost-bar-alpha`, `--halo-veil`) have light and dark values and were set by measured contrast, not taste: with every creature of a pack gathered right behind the text, body text keeps at least 5.6:1 (see "Living background" for the numbers). Re-measure if you lower them. Without `backdrop-filter`, or with `prefers-reduced-transparency: reduce`, frost falls back to opaque surfaces.

Three rules keep frost working:
- Frost and the halo go only where contrast needs them: content and on-page text over the living background or over a picture. They are never decoration: no halo on text inside a card or on small labels, no glass chips for looks, and where frost is used it stays subtle.
- Controls, menus and dialogs stay opaque.
- Do not fade a wrapper that holds frost with an opacity animation: the blur only sees what is inside the fading group. `.reveal` and `.stagger` already skip such wrappers and animate their children instead.

### Living background

Creatures that live on the page, behind the content: dot pixel art (every pixel a round dot, the dot's size its shading) drawn by a small, dependency-free engine in `src/components/living-background/`. **Off by default.**

- **Turn it on:** set `appearanceConfig.livingBackground` in `src/config/site.ts` to `"sea"` or `"sky"`, or build with `NEXT_PUBLIC_LIVING_BACKGROUND=sea|sky`. `LivingBackground` in `app/layout.tsx` does the rest. A page can ask for another pack, or none, with `livingBackgroundOverride.request(pack | null)` (the showroom's atmosphere picker does, while its section is on screen).
- **Packs:** `packs/sea` (sharks on a towed spine that hunt the pointer and now and then circle it in a frenzy; crabs that scuttle and raise their claws at a shark) and `packs/sky` (a murmuration where each bird follows its seven nearest neighbours; a hawk that soars, stoops at the pointer and casts a shadow that shows its height). Each pack is one folder and one line in `packs.ts`, loaded on demand; delete what a product does not use.
- **Engine:** one canvas per creature placed in page coordinates (the browser scrolls them with the content; a frame repaints only the squares creatures are in, so frost re-blurs only where something moves), pointer in page space, pixel ratio capped at 2, creatures far from the screen not drawn, loop stopped in a hidden tab, one still frame with reduced motion, day look (flat dots and shadows) and night look (dots lit from within) from the theme, full cleanup on unmount, and a frame budget (4 ms by default) that steps quality down if script time stays over it.
- **Write a pack:** implement `Pack` from `engine/types.ts` (`creatures`, `resize`, `step`, `setLook`, optionally `gather`). Each `Creature` reports its centre, a `reach` no dot ever exceeds, a `z` order and `draw(ctx)` in page px. `spriteLayers` and `DotBatch` in `engine/dots.ts` give you dot sprites and batched day/night drawing.

Measured on an Apple M5 in headless Chrome, on the former `/atmosphere` page (now `/#atmosphere`), every creature of the pack gathered right behind the text. Each number is the contrast with the worst background pixel within 2 px of the glyphs, the lower of 1440 and 390 px wide; the empty page is in brackets. WCAG AA asks 4.5:1 for body text.

| Text | Sea, light | Sea, dark | Sky, light | Sky, dark |
|---|---|---|---|---|
| Body text on a frosted card | 7.25 (8.38) | 5.62 (7.75) | 7.30 (8.38) | 6.53 (7.75) |
| Body text under the halo | 6.55 (8.10) | 5.75 (8.13) | 6.24 (8.10) | 6.60 (8.13) |
| Headings under the halo | 11.23 (17.18) | 7.02 (17.94) | 10.83 (17.18) | 10.82 (17.94) |

Script cost per frame at 60 fps (simulate 1/60 s + paint), same machine, three 10-second runs with the pointer moving, pixel ratio 2: sea 0.3–1.4 ms (9–11 creatures), sky 0.8–2.2 ms (23–41 creatures), light or dark, 1440 or 390 px wide. Every run stayed under the 4 ms budget and quality never stepped down; in the run where Chrome delivered frames at full rate, the page held 60 fps in all eight cases. The atmosphere section (`/#atmosphere`) shows the live numbers.

### Surface model

Four surface tones encode elevation:

| Tone | When to use | CSS |
|---|---|---|
| `raised` (default) | Cards, panels, dialogs | `depth-surface` + `background-100` |
| `flat` | Inline sections, sidebars | `background-100`, no elevation |
| `frost` | Content over a living background or a picture | `.frost` + `depth-surface` |
| `sunken` | Code blocks, inset areas, inner wells | `background-200` + inset shadow |

The `.depth-surface` utility class (defined in `globals.css`) layers three effects: an inset top highlight, an inset bottom shadow, a faint drop shadow, and a `::after` pseudo-element adding a 1 px inner border. This gives raised surfaces a subtle 3D quality without explicit box-shadow tokens.

### Signals as light

Status never paints a box or a word. It is light, from `--c` (a CSS colour such as `var(--ds-green-700)`), with a `--glow-alpha` that is stronger at night:

| Look | Where | Use |
|---|---|---|
| Row-edge light | `StatusDot` (default `variant="edge"`), `RecordTable rowSignal` | A thin light on a row's left edge that leaks a little into it. The row needs `relative` and ~12 px of left padding. `dashed` draws a hairline for something not started. In tables it replaces status pills: the state's word sits in a plain column. |
| Light dot | `StatusDot variant="light"`, `StatusSignal` dot/inline/cell | A dot of light with a soft rim of its own colour, no dark ring. |
| Light capsule | `Badge`, `StatusSignal variant="pill"` / `"glass"` | A small frosted capsule that follows the theme, with a soft halo of the state's hue. |
| Live | `LiveIndicator` (`"wave"` default, `"heartbeat"`, `"ago"`), `StatusSignal pulse` | One ring of light leaves the dot every few seconds; or a line of the latest values that flows left; or "Live · updated 2 s ago" with one brightening when data lands. Stops off screen, in a hidden tab and under reduced motion. |
| Frosted tag | `GlassTag` | A neutral frosted tag that matches the theme, the same on the page and over a picture. |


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

The small mono, uppercase labels you see in the catalog ("S-01 · 01 / Foundation", "Color tokens") exist only to name the sections of this template's own showroom and docs. They are documentation, not product UI:

- They come from `src/components/catalog/catalog-label.tsx` (`CatalogLabel`, `CatalogSectionHeader`, `CatalogPanel`), which only catalog code uses: `src/components/{catalog,showroom,docs}` (the showroom that `src/app/page.tsx` renders). Token names and code samples inside the catalog may stay mono.
- A component's catalog ID ("CARD-01") is a `ComponentIdBadge` (`src/components/catalog/component-id-badge.tsx`): out of sight until its card is under the pointer or the button has focus, always in the tab order, shown on touch screens; a click copies the ID.
- Product-facing code (`src/app/*.tsx`, the site shell and section nav in `components/layout`, `components/examples`, `src/features`) and the primitives in `components/ui` do not render mono section labels. `SectionHeader` and `DataPanel` have no eyebrow prop. If a section genuinely needs a small heading, use sans text from `typography.tsx`, no mono and no forced uppercase; usually the title alone is enough.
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
| `Button` | `components/ui/button.tsx` | `variant`: primary (ink with a soft inner rim of light), secondary, ghost · `size`: md, sm · `icon` prop for Lucide icons. Sinks when pressed, springs back on release (`.srt-btn`) |
| `ButtonLink` | `components/ui/button.tsx` | Same API as Button, renders `<a>` |
| `Badge` | `components/ui/badge.tsx` | A light capsule: neutral word, `tone` adds a dot of light and a soft halo of that hue |
| `Card` + `CardHeader` + `CardTitle` + `CardDescription` + `CardFooter` | `components/ui/card.tsx` | A frosted card (translucent page colour, soft blur, hairline rim). `tone="accent"` / `"warning"` add a line of light along the top edge, never a coloured box; `muted` and `dark` stay opaque |
| `Surface` | `components/ui/surface.tsx` | `tone`: flat, raised, sunken |
| `SectionHeader` | `components/ui/surface.tsx` | Paired with Surface; accepts `title`, `summary`, `action` (no eyebrow: mono section labels are catalog-only) |
| `ThemeToggle` | `components/ui/theme-toggle.tsx` | Light/dark choice over the OS default; `aria-pressed`, stored in `localStorage` |
| `Magnetic` | `components/ui/magnetic.tsx` | Wraps the one call to action that leans toward the pointer and springs back (`strength`) |
| `MediaFrame` | `components/ui/media-frame.tsx` | A picture in its own light: a blurred copy glows behind the frame and the caption, nothing is written on the picture. The caption has `title`, `details` and the picture's main colours as dots of light, read from the pixels (`colors`, 0 hides them; `lib/image-palette.ts`). `aspectRatio`, a pointer lens that stays still under reduced motion |
| `ContactCard` | `components/ui/contact-card.tsx` | Frosted invitation: `email` to click or copy, `place` and `timeZone` for the local time, `title`, `actionLabel` |

### Data display

| Component | Path | Notes |
|---|---|---|
| `DataTable` | `components/ui/data-table.tsx` | Generic typed table; column definitions via `TableColumn<T>[]`. Optional `onRowClick` and `cellHeight` |
| `RecordTable` | `components/ui/record-table.tsx` | Richer table with status, actions per row; `RecordTableColumn<T>[]`. `density="roomy"` for reading-heavy tables; `rowSignal` puts the row's state as a light on its left edge (no pills in cells) |
| `RecordCard` | `components/ui/record-card.tsx` | A frosted card for one record (title, description, content, footer); `tone` is a light on the top edge |
| `DetailList` | `components/ui/detail-list.tsx` | Key and value pairs with no boxes. Default `variant="grid"`: small muted label on top, the value larger below, two columns. `variant="ruled"`: label left, value right, thin lines between rows. Optional `color` puts a dot of light before a value |
| `DataPanel` | `components/ui/data-panel.tsx` | Key-value grid for metadata or stats |
| `Gauge` | `components/ui/gauge.tsx` | A share out of 100. Default `variant="ring"`: a ring clock, each value a ring swept from twelve o'clock (`rings` puts two or three inside one another with a legend; one value shows its number in the middle). `variant="arc"`: a thin 270° arc with a glowing cap at the value, the number, a label and a `word` beside a dot of light. `variant="vessel"`: a small glass that fills to the value, springs and sways once when it changes (`gauge-vessel.tsx`; `size` is its height). Sweeps in once; still under reduced motion |
| `MetricTile`, `MetricList` | `components/ui/metric-tile.tsx` | A key number. Default `variant="sentence"`: a dot of light, the number big, then a short sentence ("99.9% uptime over the last 30 days"); a `MetricList` puts several on one frosted panel with thin rules. `variant="tile"`: frosted tiles with a label, the number and a state `word` |
| `InteractiveConfusionMatrix` | `components/ui/confusion-matrix.tsx` | Rows actual, columns predicted. Default `variant="dot"`: neutral cells, a dot sized by the cell's share of its row, red light only on mistakes. `variant="ink"`: no hue, ink strength is the share (the low-contrast middle band is skipped so the numbers keep 4.5:1), the right calls ringed. `variant="bubble"`: bubbles you hover, focus or tap to read the cell as a sentence |
| `LiveTrainingTerminal` | `components/ui/live-training-terminal.tsx` | A frosted card for a long-running job: the verdict as a dot of light and a word, loss / speed / finish as plain numbers, a thin progress line, and the raw output line (the only mono). `useSimulatedTraining({ running })` drives it without a backend; its loops stop off screen |
| `ProgressCell` | `components/ui/progress-cell.tsx` | Inline progress for table cells; NaN-safe, clamps 0–100, renders `—` for missing values. `variant`: `"liquid"` (default: a capsule of liquid that springs and ripples to a new value) or `"dots"` (ten large dots, the leading one glows); `role="progressbar"`, optional `label` |
| `ToggleCell` | `components/ui/toggle-cell.tsx` | The liquid `Toggle` for table cells (`label` for screen readers, `variant="word"` too) |
| `FerroVessel` | `components/ui/ferro-vessel.tsx` | A small vessel of ferrofluid filled to a share, a quiet accent beside a number; a few cones rise under the pointer |
| `CompanyLogo` | `components/ui/company-logo.tsx` | Logo avatar; vendor-neutral via `src` or `resolveSrc(domain)`. Without a picture: a frosted square with the initials and a small dot of light whose hue comes from the name (`nameHue` in `lib/name-hue.ts`) |
| `AvatarGroup` | `components/ui/avatar-group.tsx` | Round avatars that overlap and open up on a spring under the pointer or focus; each is a button with the name, and a polite live line says whose it is |
| `DotField` | `components/ui/dot-charts.tsx` | A total as a few hundred dots coloured by group (`groups: { label, count, color? }[]`; no colour = soft muted fill, "not known"). `perDot` (default `"auto"`: a round unit for ~500 dots, ~260 on phones, split by largest remainder), `motion="liquid"` (pour in, one slow drift, same-colour dots merge like drops, pointer parts them; drawn by the ferrofluid engine, one bead per dot, with the Canvas2D painter as fallback; paused off screen and in a hidden tab) or `"still"`; reduced motion is always still |
| `DotHistogram` | `components/ui/dot-charts.tsx` | Counts over a log scale as stacks of dots, one dot ≈ N items (`perDot` or picked from `maxStack`), with named `marks`; bins from `logBins()`; `motion="liquid"` pours the dots in |

### Story charts (`components/ui/charts`)

Charts that say one thing clearly and keep the exact numbers a click away. Every one takes plain data (labels, values, a CSS colour or `var(--token)` per group, optional links), has a "Show the numbers" table (`NumbersTable`), keeps text neutral and colour as light, never relies on colour alone (labels, codes, hatching, outlines), works at 390 px, enters once on first view (calm, on springs), is still under reduced motion, and runs no loop off screen. Where a chart bends the scale (a thin level drawn at 2 px, rings opened up, a log axis) it says so under the chart. No chart library: SVG, a little canvas, CSS.

| Component | Path | Notes |
|---|---|---|
| `SentenceStat`, `SentenceCards` | `components/ui/charts/sentence-stat.tsx` | One number said as a sentence, a proportional bar with a bracket over the parts that matter, then short sentence cards with a thin meter each |
| `TileWaffle`, `ShareWaffle` | `components/ui/charts/tile-waffle.tsx` | 100 big rounded tiles (largest remainder, always exactly 100); press a legend row to light its tiles. `ShareWaffle`: one share of a total as a small 10 × 10 |
| `VesselFill`, `VesselShelf` | `components/ui/charts/vessel-fill.tsx` | A measuring glass filled in layers to a share, a dashed mark for "what if", leader labels; the liquid rises and settles once. A shelf of small glasses for single shares (levels under 2 px drawn at 2 px, and it says so) |
| `SoftTreemap` | `components/ui/charts/soft-treemap.tsx` | Squarified, soft corners, optional groups with an emphasised one, hatched rooms for the unknown; small rooms named in the legend |
| `FlowRiver` | `components/ui/charts/flow-river.tsx` | A tree (`ChartNode`) as a river from the whole to its kinds, drawn in left to right; hover or focus a kind to light its whole path |
| `DumbbellChart` | `components/ui/charts/dumbbell.tsx` | Value against target per row: a ring for the target, a dot of light for the value, the line between them is the gap; numbers at the end of each row. Both marks slide out from zero on first view |
| `RingClock` | `components/ui/charts/ring-clock.tsx` | The same tree as concentric rings that sweep in like a clock hand; "Open up the small slices" magnifies chosen leaves and says the arcs are no longer to scale |
| `FlockShare` | `components/ui/charts/flock-share.tsx` | A count as a flock (canvas): one mark per N items flies in and lines up in rows by group. `glyph`: `"bird"` (default), `"dot"` or your own draw function |
| `LogSteps` | `components/ui/charts/log-steps.tsx` | Ordered steps on a log scale as a staircase, with ×/÷ ratios on the risers and the values that sit off the scale listed beside it |
| `MediaGroups` | `components/ui/charts/media-groups.tsx` | Named examples with pictures, grouped by kind with each group's count and a proportional index; cards scroll sideways inside their row on phones |
| `FieldNotes`, `FieldNotesCurve` | `components/ui/charts/field-notes.tsx` | Charts that annotate themselves: hairline ink draws in, the part that matters is circled with a line of its own light and opened up through a soft beam, side notes get a leader. `FieldNotesCurve`: a log-axis distribution with a shaded band and named values circled |
| `ChartDot`, `NumbersTable`, `ChartFoot`, hooks | `components/ui/charts/chart-kit.tsx` | Shared pieces: legend dot (glows at night), the numbers table, the note line, `useFirstView`, `useOnScreen`, `useReducedMotion`, `useWidth`, `tint()` |

Entrances are CSS in `globals.css` ("Charts"): `data-chart-motion="hidden" | "shown"` on a chart's root, `data-enter`, `data-grow`, `data-pop` or `data-fade` on its parts, `--d` for each delay.

### Form controls

| Component | Path | Variants / props |
|---|---|---|
| `Toggle` | `components/ui/toggle.tsx` | Switch (`checked`, `onChange`, `label`). `variant`: `"liquid"` (default: the knob flows across like a drop, green light fills the track), `"word"` (On / Off written in the track), `"row"` (the whole row is the switch, with `hint`) |
| `Segmented` | `components/ui/toggle.tsx` | Radio group for small enumerations with a liquid thumb: the leading edge springs ahead, the thumb stretches across and gathers in the new option; arrow keys, Home, End; `label` |
| `Spinner` | `components/ui/spinner.tsx` | Replaces Loader2 + animate-spin. `variant`: `"dots"` (default: three gathering dots of light) or `"drop"` (a liquid drop); `done` settles them (one green dot, a drop with a check); `label` makes it a polite live region |
| `CalmField` | `components/ui/calm-field.tsx` | What replaces dense dot grids and striped patterns. `variant`: `"ferro"` (default: one ferrofluid drop that leans toward the pointer, light behind it), `"sparse"` (a sparse grid, only dots near the pointer light), `"pool"` (a pool of light under a frosted panel, `children`) |
| `PreferenceRow` | `components/ui/toggle.tsx` | Settings row: title + hint + control slot |
| `SearchInput` | `components/ui/search-input.tsx` | Controlled (`value`/`onChange`) or uncontrolled (`onSubmit`). Default `variant="results"`: a large field that lists live `items` below as you type (match in bold, arrows + Enter → `onSelect`) and counts them ("8 of 48") with a line of light that grows with the share. `variant="frosted"`: quiet frosted field, `shortcut` key hint (also focuses it), clear button |
| `Calendar` | `components/ui/calendar.tsx` | `mode`: single, range. Default `variant="month"`: ink circles for chosen days, a rail of light under a range, the range said in words; arrow keys, Page Up/Down. `variant="week"`: a strip of days that springs the chosen day to the middle, with `agenda(date)` listed below |

### Typography

| Export | Path | Notes |
|---|---|---|
| `text` | `components/ui/typography.tsx` | Central type scale as composable class strings (`text.pageTitle`, `text.caption`, …); sans-only |

### Status & signals

| Component | Path | Variants |
|---|---|---|
| `StatusSignal` | `components/ui/status-signal.tsx` | dot, inline, cell (a light dot and the word), pill and glass (a light capsule); `pulse` adds the live wave |
| `StatusDot` | `components/ui/status-signal.tsx` | `variant`: edge (default, a light on the row's left edge; `dashed` for drafts), light (a dot of light), ferro (a ferrofluid drop of the state's light that falls into place when the state changes; `status-drop.tsx`) |
| `LiveIndicator` | `components/ui/live-indicator.tsx` | `variant`: wave (default), heartbeat (`values`, `unit`, `caption`), ago (`updatedAt`, `detail`); `live={false}` shows Paused |
| `GlassTag` | `components/ui/glass-tag.tsx` | A theme-matching frosted tag; `tone` is accepted for compatibility and ignored |

### Navigation & menus

| Component | Path | Notes |
|---|---|---|
| `RecursiveMenu` | `components/ui/recursive-menu.tsx` | Nested menu tree from a data array |
| `Pagination` | `components/ui/pagination.tsx` | Default `variant="slider"`: "Page 3 of 21" over a glowing rail; drag or flick the thumb (momentum, then it snaps to a page), tap the rail, or use arrows, Page Up/Down, Home, End (`role="slider"`). `variant="numbers"`: page numbers slide under a fixed frosted pill like a camera's mode picker (swipe, flick, click, arrows; a listbox). Physics in `lib/snap-physics.ts` + `lib/use-snap-drag.ts`; `onPageChange` fires when it lands |

### Overlays

| Component | Path | Notes |
|---|---|---|
| `DialogFrame` | `components/ui/overlay-frame.tsx` | Radix Dialog window born from the button that opened it (grows out of it, folds back into it), light leaking softly from behind; Radix keeps focus, Escape and focus return. Pair with `<Dialog.Overlay className="srt-veil">` |
| `DefaultDialogFooter` | `components/ui/overlay-frame.tsx` | Cancel + confirm button row for dialogs |
| `Alert` | `components/ui/alert.tsx` | Icon, bold word, sentence, optional action, close. `duration` makes it timed: a line of light fills and closes it; hover, focus, off screen or a hidden tab hold it; reduced motion never closes by itself. `tone`: info, success, warning, danger |
| `Toast`, `ToastProvider` | `components/ui/toast.tsx` | Default `variant="countdown"`: Radix toast at the lower right whose light line runs down, pausing (and saying so) while pointed at or focused. `variant="inline"`: no card, one status line beside the control, the dot blooms when it changes |
| `InfoTooltip` | `components/ui/info-tooltip.tsx` | Default `variant="bloom"`: the label's dot grows into the tip. `variant="thread"`: a thread of light joins the dot to the tip. Portalled with fixed coordinates, flips when there is no room, Escape closes |
| `CommandMenu` | `components/ui/command-menu.tsx` | Combobox over a short command list. Default `variant="spotlight"`: one large field, the selected result glows in its colour. `variant="sliding"`: a lit row springs between items. The Ctrl/Cmd K palette uses it |

### Actions & search

| Component | Path | Notes |
|---|---|---|
| `ActionBar` | `components/ui/action-bar.tsx` | Contextual action strip (bulk actions, etc.) |
| `SearchFilterHeader` | `components/ui/search-filter-header.tsx` | Search input + `FilterButton` slot |

### State feedback

| Component | Path | Notes |
|---|---|---|
| `StatePanel` | `components/ui/state-panel.tsx` | Empty, loading or error. Default `look="panel"`: a frosted panel, a dot of light for the state, and while loading a slow line of light instead of a spinner. `look="skeleton"`: the shape of the content breathes while loading and fades back for a message. `look="dots"`: eight dots drift, gather into a turning ring while loading and scatter with one red on an error. `look="ferro"`: one ferrofluid drop that breathes when empty, gathers while loading and splits on an error (`StateDrop` in `ferro-drop.tsx`). Loops only on screen; still under reduced motion |
| `StateBlock` | `components/ui/state-block.tsx` | A `StatePanel` tile with a corner slot; `color` is the state's light, a string `action` becomes a small button |
| `EmptyState` | `components/ui/empty-state.tsx` | Drop-in empty / error / loading placeholder for content regions (`variant` is the state, `look` the style; see `StatePanel`) |

### Utilities (`src/lib`)

| Export | Path | Notes |
|---|---|---|
| `cn` | `lib/cn.ts` | `clsx` + `tailwind-merge` class combiner |
| `CATEGORICAL_PALETTE`, `categorical`, `CHART_ACCENT`, `AXIS_TICK`, `GRID_STROKE` | `lib/chart-theme.ts` | Shared chart palette + axis/grid tokens for Recharts |
| `getScoreColor`, `getScoreGrade` | `lib/score-colors.ts` | Map a 0–100 score to a signal color (for a dot) and a letter grade |
| `THEME_SCRIPT`, `currentTheme`, `setTheme`, `subscribeTheme` | `lib/theme.ts` | Light/dark choice, restored before first paint |
| `Ferro`, `useFerro`, `FerroSim`, `showGlyphs`, `ferroStats` | `lib/ferro/` | The ferrofluid engine (beads, magnets, a reservoir; splat → field → tiled composite). Every accent on a page shares one WebGL2 context and one animation loop; Canvas2D fallback; paused off screen; one still frame under reduced motion. Light: ink with white glints. Dark: `darkLook` `"graphite"` (default, ≥ 3:1 on every scene), `"mercury"` or `"glow"`. Keep it a quiet accent: spikes and drips are off by default. Live frame cost per accent: `window.__srtFerro.stats()` |
| `stepSpring`, `createSpan`, `aimSpan`, `stepSpan` | `lib/spring.ts` | Damped springs for liquid controls; a two-edge span that stretches and gathers (the segmented thumb) |
| `logBins`, `dotUnit`, `dotsFor`, `allocateDots`, `fieldGrid`, `neckAmount`, `logTicks`, `dotGrid` | `lib/dot-scale.ts` | Scales for dot charts: round units, largest-remainder dots per group, the waffle grid, metaball merging |
| `allocateTotal`, `logScale`, `stepRatio`, `spreadLabels`, `formatShare`, `formatCount` | `lib/chart-scales.ts` | Whole units that add up exactly, log positions, "÷9.3" step ratios, labels pushed apart, shares as people say them |
| `squarify` | `lib/squarify.ts` | Squarified treemap layout |
| `ChartNode`, `padTree`, `flowLayout`, `treeLeaves` | `lib/flow-layout.ts` | The tree type the river and the rings share, padding shallow leaves to one depth, and the river (sankey) layout |
| `ringLayout`, `ringShares` | `lib/ring-layout.ts` | Ring angles from twelve o'clock, with "open up" magnification of chosen leaves |

---

## The single-page showroom

`/` is the whole showroom: a short intro, then twelve groups in reading order, each an anchor on the page.

| # | Group (`#id`) | Sections (`#id`) |
|---|---|---|
| 01 | Foundation `#foundation` | colour tokens `#tokens`, theme and config `#theme` |
| 02 | Type `#type` | type scale, score signals, chart palette `#typography` |
| 03 | Surfaces and frost `#surfaces` | frost and light `#frost`, media frames `#media` |
| 04 | Buttons and menus `#buttons` | buttons `#actions`, menus `#menus`, command menu `#command` |
| 05 | Forms `#forms` | form system `#form-system`, controls `#controls`, uploads `#uploads` |
| 06 | Tables `#tables` | tables `#data-tables`, workflows `#workflows` |
| 07 | Cards `#cards` | card system `#card-system` |
| 08 | Charts `#charts` | Recharts `#graphs`, dot charts `#dot-charts`, sentences and shares `#story-charts`, parts of a whole `#part-charts`, crowds, steps and faces `#crowd-charts`, field notes `#field-notes` |
| 09 | Motion `#motion` | animation `#animation`, motion lab `#motion-lab` |
| 10 | Atmosphere `#atmosphere` | living background `#living` |
| 11 | Patterns `#patterns` | contact and CTA `#contact`, states, auth, jobs, realtime, settings, blueprint |
| 12 | Templates `#templates` | page templates, examples `#examples` (`#example-dashboard`, `-admin`, `-realtime`, `-workflows`), usage notes, component reference `#reference` (`#doc-<slug>`), start a product `#start` |

The story-chart sections each start with "Same charts, other data": the same components shown with the birds.sezer.ai IUCN snapshot (real numbers) or an invented project portfolio (`data/showroom-chart-samples.ts`).

**One list drives everything.** `src/data/showroom-sections.ts` holds the groups and sections in order. The page (`components/showroom/showroom-page.tsx`), the section nav, the Ctrl/Cmd K palette (`data/showroom-command-items.ts`) and the tests read it; add, rename or move a section there.

**Navigation stays on the page.** On wide screens (xl and up) a sidebar lists the groups and opens the current group's sections, with a pill of light that springs to the current item as you scroll; below xl a sticky bar names where you are and opens the full list as a sheet. Both follow the scroll (scroll-spy). Every same-page link, the nav and the palette go through `jumpTo` in `src/lib/in-page-navigation.ts`: short hops scroll smoothly, long jumps and reduced motion jump instantly, and the target lands below the sticky bar (`--showroom-scroll-mt`). Ctrl/Cmd K searches groups, sections, registered components, component docs and examples, and jumps to them.

**It loads in pieces.** The intro, the tokens, media frames, menus, cards, the blueprint and "Start a product" render on the server. Every other section is its own chunk, fetched and mounted only when it comes within 1,200 px of the viewport (`LazyMount` + `next/dynamic` in `components/showroom/lazy-showcases.tsx`). Until then a placeholder holds the section's measured height, so anchors below it stay put; after changing a section a lot, re-measure its height at 390 and 1440 px and update `estimates` there.

**The living background runs only in its zone.** The atmosphere group asks for a pack (the sea, or `?pack=sea|sky|off` from the URL) while it is on screen and gives it back when you scroll away, so one pack at most is ever running and nothing moves behind the rest of the page. The reader's pick is kept for the next visit.

**Old routes redirect.** The showroom used to be one route per section. Every old route answers with a permanent redirect to its anchor (`src/config/legacy-routes.ts`, read by `next.config.ts`), query string included:

| Old route | Now |
|---|---|
| `/buttons`, `/forms`, `/tables`, `/charts`, `/cards`, `/motion`, `/templates`, … | `/#buttons`, `/#forms`, `/#tables`, … |
| `/atmosphere?pack=sky` | `/?pack=sky#atmosphere` (the sky starts there) |
| `/components/<slug>` | `/#doc-<slug>` (that row opens) |
| `/components/docs` | `/#reference` |
| `/examples/<name>` | `/#example-<name>` |
| `/components`, `/showroom`, `/overview` | `/` |

### Removing the showroom from a product

The showroom is the template's catalog, not part of a product. To start a product:

1. Replace `src/app/page.tsx` with the product's home. Render it inside `SiteShell` (pass your own `navigation` and `commandItems`, or none) or your own shell.
2. Delete `src/components/showroom`, `src/components/docs`, `src/components/catalog`, `src/components/examples`, `src/data/showroom*.ts` (the chart samples and `public/showroom` go with it), `src/data/component-registry.ts`, `src/data/component-docs.ts` and `src/config/catalog-layout.ts`.
3. Delete `src/config/legacy-routes.ts` and the `legacyRedirects()` line in `next.config.ts`. Keep only the host redirects you still need.
4. Keep `components/ui`, `components/layout`, `components/living-background`, the tokens in `globals.css` and the theme script.

---

## Deployment (Cloudflare Workers)

The site runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare), worker `srt-template`, at **template.sezer.ai** (custom domain in `wrangler.jsonc`; `workers_dev` stays on as a fallback and 301s to the custom domain).

```bash
npm run preview   # build for Workers and serve locally with wrangler (workerd)
npm run deploy    # build and deploy to Cloudflare
npm run upload    # build and upload a new version without deploying it
```

- The page is prerendered, so the incremental cache is the static-assets cache (`open-next.config.ts`); no R2 bucket. `/api/health` and `/api/ready` are dynamic and run in the Worker.
- `next/image` goes through the Cloudflare Images binding (`IMAGES`).
- `public/_headers` makes `/_next/static/*` immutable for a year.
- `next.config.ts` 301s `reference.imsezer.com` (the old Vercel showroom domain) and the workers.dev host to `https://template.sezer.ai`, same path and query. The old domain only reaches the Worker once its DNS record points here and it is added as a custom domain.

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
    layout.tsx          ← Root layout (Geist font, theme script, living background)
    page.tsx            ← The single-page showroom
    api/health, api/ready ← Deployment health probes
  components/
    layout/             ← SiteShell, section nav (sidebar, sheet, scroll-spy), header, footer, command palette
    living-background/  ← Engine + packs (sea, sky) for creatures behind the page
    showroom/           ← The showroom page, its sections, LazyMount and the lazy section map
    docs/               ← Component reference rows and live previews
    examples/           ← Composed dashboard, admin, realtime, and workflow screens
    catalog/            ← Catalog-only mono labels
    ui/                 ← All reusable primitives
      charts/           ← Story charts (sentence, waffle, vessel, treemap, river, rings, flock, steps, faces, field notes)
  config/
    capabilities.ts     ← Platform capability definitions
    legacy-routes.ts    ← Old showroom routes → anchors (read by next.config.ts)
    site.ts             ← Site name, tagline, appearance (living background)
  data/
    showroom-sections.ts      ← Groups and sections of the page, in order
    showroom-command-items.ts ← What Ctrl/Cmd K can jump to
    component-registry.ts     ← Registered components and their anchors
    component-docs.ts         ← Component documentation entries
    operations.ts, showroom.ts ← Scenario data for the showcases
  lib/
    cn.ts               ← clsx + tailwind-merge helper
    chart-scales.ts, squarify.ts, flow-layout.ts, ring-layout.ts ← Pure chart layout, with tests
    in-page-navigation.ts ← jumpTo: offset, reduced motion, lazy targets
  server/
    contracts/          ← Adapter and platform contracts
    adapters/           ← Adapter slots (empty, ready to fill)
wrangler.jsonc, open-next.config.ts ← Cloudflare Workers deployment
```

---

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the single-page showroom. Jump with the section list or Ctrl/Cmd K; old links such as `/buttons` redirect to their anchor.

```bash
npm run build   # production build
npm run lint    # ESLint
npm run typecheck # TypeScript validation
npm run check   # lint + typecheck + tests + production build
npm run preview # Cloudflare Workers build, served locally
```

---

## Extending the template

- **Add a showroom section** — add it to `src/data/showroom-sections.ts`, render it in `sectionContent` (`showroom-page.tsx`) or as a lazy entry in `lazy-showcases.tsx` with a measured height, and it appears in the nav, the palette and the tests.
- **Add a product page** — create a route under `src/app/`, wrap its content in `SiteShell`, and use `Surface` + `SectionHeader` for the content structure.
- **Add a new primitive** — create it in `src/components/ui/`, keep all color references on `--ds-*` tokens, and add a demo block to the relevant showroom section.
- **Add a server adapter** — implement the relevant contract from `src/server/contracts/runtime.ts` and place the file in the matching `src/server/adapters/<slot>/` directory.
- **Turn on a living background** — set `appearanceConfig.livingBackground` in `src/config/site.ts`; put content on `tone="frost"` surfaces and give text that sits on the page `.frost-ground .frost-hug`; then measure contrast over the creatures in the showroom's atmosphere section (`/#atmosphere`).
- **Add a design token** — declare the HSL value tuple in `:root` in `globals.css`, then add the resolved `hsla()` alias below the existing aliases. Dark-mode override goes in the `@media (prefers-color-scheme: dark)` block.
