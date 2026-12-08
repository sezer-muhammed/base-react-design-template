import type { ReactNode } from "react";
import { ComponentCommandPalette, type CommandItem } from "@/components/layout/component-command-palette";
import { GlobalCommandSearch } from "@/components/layout/global-command-search";
import { InPageLinks, type SectionNavGroup } from "@/components/layout/section-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader, SiteSidebar } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

/**
 * The page frame: a sidebar on wide screens and a sticky bar below xl, both listing `navigation` (the page's
 * sections, with scroll-spy); the Ctrl/Cmd K palette over `commandItems`; the footer. Built for one long page
 * whose sections are anchors; a product passes its own sections and items, or none.
 */
export function SiteShell({
  children,
  commandItems = [],
  navigation = [],
}: {
  children: ReactNode;
  commandItems?: readonly CommandItem[];
  navigation?: readonly SectionNavGroup[];
}) {
  const fallbacks = Object.fromEntries(
    commandItems.flatMap((item) => (item.fallbackId ? [[item.anchor, item.fallbackId] as const] : [])),
  );

  // overflow-x: clip, not hidden: text halos (.frost-ground) bleed 12px past the words, and at the right edge
  // that must not widen the page; clip (unlike hidden) keeps the sticky sidebar and bar working.
  return (
    <main
      aria-label="Application"
      className="min-h-screen overflow-x-clip text-[var(--ds-gray-1000)]"
    >
      <SkipLink />
      <InPageLinks fallbacks={fallbacks} />
      <div className="min-h-screen xl:grid xl:grid-cols-[280px_minmax(0,1fr)]">
        <SiteSidebar navigation={navigation} />
        <div className="min-w-0">
          <div className="sticky top-0 z-30 px-2 pt-2 sm:px-3 xl:hidden">
            <SiteHeader navigation={navigation} />
          </div>
          <div className="flex min-h-screen min-w-0 flex-col px-2 pb-3 pt-2 sm:px-3 xl:px-3 2xl:px-4">
            <GlobalCommandSearch />
            <div className="min-w-0 flex-1" id="main-content" tabIndex={-1}>
              {children}
            </div>
            <SiteFooter />
          </div>
        </div>
      </div>
      <ComponentCommandPalette items={commandItems} />
    </main>
  );
}
