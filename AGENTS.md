<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Design rules

- **Mono section labels are catalog chrome; product pages and UI primitives never render them.** The small mono, uppercase labels ("S-01 · 01 / Foundation", "Color tokens") name the sections of this template's catalog. Use them only through `src/components/catalog/catalog-label.tsx` from catalog code (`src/app/(catalog)`, `src/app/components`, `src/app/showroom`, `src/components/{catalog,showroom,docs}`). Product-facing code (`/`, `/overview`, `/examples`, `components/layout`, `components/marketing`, `components/examples`, `src/features`) and `components/ui` use sans text only: no `font-mono`, no forced `uppercase`, no eyebrow above titles. `npm run lint` enforces this; see README "Catalog-only section labels".
