<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Design rules

- **Mono section labels are catalog chrome; product pages and UI primitives never render them.** The small mono, uppercase labels ("S-01 · 01 / Foundation", "Color tokens") name the sections of this template's catalog. Use them only through `src/components/catalog/catalog-label.tsx` from catalog code (`src/app/(catalog)`, `src/app/components`, `src/app/showroom`, `src/components/{catalog,showroom,docs}`). Product-facing code (`/`, `/overview`, `/examples`, `components/layout`, `components/marketing`, `components/examples`, `src/features`) and `components/ui` use sans text only: no `font-mono`, no forced `uppercase`, no eyebrow above titles. `npm run lint` enforces this; see README "Catalog-only section labels".
- **Depth through light and frost; colour as light.** Text stays neutral. Colour appears only as light: a `StatusSignal` dot, a `.light-leak` glow, the creatures of the living background. No coloured text, no coloured boxes.
- **Frost for content, a halo for text on the page.** Over a living background or a picture, content goes on `tone="frost"` (`Surface`, `Card`, `DataPanel`) or `.frost`; sticky bars use `.frost .frost-bar`; headings and intros that sit straight on the page get `.frost-ground .frost-hug`. Controls, menus and dialogs stay opaque. Never fade a wrapper that holds frost with an opacity animation.
- **Living background is off by default.** Turn a pack on in `appearanceConfig` (`src/config/site.ts`), not by mounting another `LivingBackground`; a page that needs a different pack asks through `livingBackgroundOverride`. Packs live in `src/components/living-background/packs/<name>/`, one folder each; delete the ones a product does not use.
- **Measure contrast over the background, not over the empty page.** Use `/atmosphere` ("Gather behind this card", or `controller.gather(x, y)` on `.living-background`) and check body text keeps 4.5:1 against the worst pixel next to the glyphs, in light and dark. Do not lower `--frost-alpha` or `--halo-veil` without re-measuring.
- **Motion is calm and optional.** Springs (`--spring`, `.lift`, `Magnetic`), never bounces; everything that moves has a `prefers-reduced-motion` path (the living background draws one still frame).
- **Dot charts: fewer, bigger dots.** Never one speck per item: `DotField` and `DotHistogram` let one dot stand for a round number of items (a few hundred dots at most, `perDot`), split by largest remainder, and say so plainly ("Each dot is 25 projects"); exact counts stay in the legend or a table. Their motion is slow and low-frequency (pour in, one drift loop, soft merging), paused off screen, still under reduced motion.
- **Copy is human.** No "Illustration:" or "the idea behind" captions; write plain sentences a person would say.
