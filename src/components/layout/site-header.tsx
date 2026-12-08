"use client";

import { Search } from "lucide-react";
import { SectionSheetNav, SectionSidebarNav, type SectionNavGroup } from "@/components/layout/section-nav";
import { StatusSignal } from "@/components/ui/status-signal";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { commandPaletteOpenEvent } from "@/config/events";
import { siteConfig } from "@/config/site";

const openPalette = () => window.dispatchEvent(new Event(commandPaletteOpenEvent));

/** The bar under xl: where you are on the page (opens the section sheet), search, and the theme toggle. */
export function SiteHeader({ navigation }: { navigation?: readonly SectionNavGroup[] }) {
  return (
    <header className="depth-surface frost frost-bar grid min-h-14 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-[8px] border border-[var(--ds-gray-alpha-400)] px-2 sm:px-3">
      <BrandLink compact />
      <div className="flex min-w-0 justify-start">{navigation?.length ? <SectionSheetNav groups={navigation} /> : null}</div>
      <div className="flex items-center gap-1.5">
        <button
          aria-label="Search this page"
          className="grid h-9 w-9 place-items-center rounded-[7px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)] text-[var(--ds-gray-900)] transition hover:bg-[var(--ds-gray-100)] focus-visible:shadow-[var(--ds-focus-ring)] focus-visible:outline-none"
          onClick={openPalette}
          type="button"
        >
          <Search aria-hidden="true" className="h-4 w-4" />
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}

/** The sidebar on xl and up: brand, theme toggle, the page's sections with scroll-spy. */
export function SiteSidebar({ navigation }: { navigation?: readonly SectionNavGroup[] }) {
  return (
    <aside
      aria-label="Site navigation"
      className="frost frost-bar hidden h-screen min-h-screen min-w-0 flex-col border-r border-[var(--ds-gray-alpha-300)] xl:sticky xl:top-0 xl:flex"
    >
      <div className="flex items-center gap-2 border-b border-[var(--ds-gray-alpha-300)] p-3">
        <div className="min-w-0 flex-1">
          <BrandLink />
        </div>
        <ThemeToggle />
      </div>

      {navigation?.length ? <SectionSidebarNav groups={navigation} /> : <div className="flex-1" />}

      <div className="border-t border-[var(--ds-gray-alpha-300)] p-3">
        <StatusSignal color="var(--ds-green-700)" variant="pill">
          template
        </StatusSignal>
        <p className="mt-2 text-[12px] leading-5 text-[var(--ds-gray-700)]">
          Press Ctrl K (⌘K on a Mac) to jump to any section or component.
        </p>
      </div>
    </aside>
  );
}

function BrandLink({ compact = false }: { compact?: boolean }) {
  return (
    <a
      aria-label={compact ? `${siteConfig.name}, back to top` : undefined}
      className="flex min-w-0 items-center gap-3 rounded-[7px] px-1 py-1 transition hover:bg-[var(--ds-gray-100)]"
      href="#top"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[7px] border border-[var(--ds-gray-1000)] bg-[var(--ds-gray-1000)] text-[12px] font-semibold text-[var(--ds-background-100)]">
        {siteConfig.shortName}
      </span>
      {compact ? null : (
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-semibold leading-5">{siteConfig.name}</span>
          <span className="block truncate text-[12px] text-[var(--ds-gray-700)]">{siteConfig.tagline}</span>
        </span>
      )}
    </a>
  );
}
