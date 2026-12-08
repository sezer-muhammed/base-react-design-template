/**
 * The showroom used to be one route per section. It is one long page at `/` now, and every old route answers
 * with a permanent redirect to the matching anchor, so links people saved keep working. Query strings pass
 * through: `/atmosphere?pack=sky` lands on `/?pack=sky#atmosphere`, and the atmosphere section starts the sky.
 *
 * next.config.ts reads this file, so it imports nothing (no `@/` aliases). A product that removes the showroom
 * deletes this file and the `redirects()` entry that uses it.
 */
export const legacyRouteAnchors: Record<string, string> = {
  "/foundation": "foundation",
  "/theme": "theme",
  "/usage": "usage",
  "/inputs": "buttons",
  "/buttons": "buttons",
  "/forms": "forms",
  "/command": "command",
  "/menus": "menus",
  "/primitives": "controls",
  "/data": "tables",
  "/tables": "tables",
  "/charts": "charts",
  "/cards": "cards",
  "/media": "media",
  "/uploads": "uploads",
  "/layouts": "templates",
  "/templates": "templates",
  "/workflows": "workflows",
  "/blueprint": "blueprint",
  "/runtime": "patterns",
  "/states": "states",
  "/auth": "auth",
  "/jobs": "jobs",
  "/realtime": "realtime",
  "/settings": "settings",
  "/atmosphere": "atmosphere",
  "/motion": "motion",
  "/animation": "animation",
  "/examples": "examples",
  "/components/docs": "reference",
};

/** Old routes that now land on the top of the page. */
export const legacyRoutesToTop = ["/components", "/showroom", "/overview"] as const;

type Redirect = { source: string; destination: string; permanent: true };

export function legacyRedirects(): Redirect[] {
  return [
    ...Object.entries(legacyRouteAnchors).map(([source, anchor]) => ({ source, destination: `/#${anchor}`, permanent: true as const })),
    ...legacyRoutesToTop.map((source) => ({ source, destination: "/", permanent: true as const })),
    // One documented primitive per route (/components/button) and one example per route (/examples/admin).
    { source: "/components/:slug", destination: "/#doc-:slug", permanent: true },
    { source: "/examples/:example", destination: "/#example-:example", permanent: true },
  ];
}
