"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { jumpTo, navigateEvent, type NavigateDetail } from "@/lib/in-page-navigation";

/** A long page's table of contents: groups, each with its sections. Every id is an element id on the page. */
export type SectionNavGroup = {
  id: string;
  label: string;
  number?: string;
  sections: readonly { id: string; label: string }[];
};

type Active = { group?: string; section?: string };

type Entry = { group: string; id: string; section?: string };

/**
 * Scroll-spy: the group and section whose heading has most recently passed under the sticky bar. While a jump
 * is under way the target stays highlighted, so the list does not flicker through every section in between.
 */
function useScrollSpy(groups: readonly SectionNavGroup[]): Active {
  const entries = useMemo<Entry[]>(
    () => groups.flatMap((group) => [{ group: group.id, id: group.id }, ...group.sections.map((section) => ({ group: group.id, id: section.id, section: section.id }))]),
    [groups],
  );
  const [active, setActive] = useState<Active>({});
  const lockedUntil = useRef(0);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      if (performance.now() < lockedUntil.current) return;
      const first = document.getElementById(entries[0]?.id ?? "");
      if (!first) return;
      const margin = Number.parseFloat(getComputedStyle(first).scrollMarginTop) || 16;
      const line = Math.max(margin + 24, window.innerHeight * 0.2);
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let found: Entry | undefined;
      for (const entry of entries) {
        const element = document.getElementById(entry.id);
        if (!element) continue;
        if (element.getBoundingClientRect().top <= line) found = entry;
        else if (!atBottom) break;
      }
      if (atBottom) found = entries[entries.length - 1];
      const next: Active = found ? { group: found.group, section: found.section } : {};
      setActive((current) => (current.group === next.group && current.section === next.section ? current : next));
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    const onNavigate = (event: Event) => {
      const { id } = (event as CustomEvent<NavigateDetail>).detail;
      const entry = entries.find((item) => item.id === id);
      if (!entry) return;
      lockedUntil.current = performance.now() + 900;
      setActive({ group: entry.group, section: entry.section });
      window.setTimeout(schedule, 950);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener(navigateEvent, onNavigate);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener(navigateEvent, onNavigate);
    };
  }, [entries]);

  return active;
}

function onNavClick(event: MouseEvent<HTMLAnchorElement>, id: string, before?: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  // In the sheet, the jump waits until the sheet has closed (see onCloseAutoFocus).
  if (before) before();
  else void jumpTo(id);
}

/**
 * The sidebar list on wide screens: every group, with the current group's sections opened beneath it. A pill of
 * soft light sits behind the current item and springs to the next one as the scroll-spy moves on.
 */
export function SectionSidebarNav({ groups }: { groups: readonly SectionNavGroup[] }) {
  const active = useScrollSpy(groups);
  const listRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  // Keep the current item visible inside the sidebar's own scroll area.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!list || !current) return;
    const top = current.offsetTop - list.offsetTop;
    if (top < list.scrollTop + 24 || top > list.scrollTop + list.clientHeight - 48) {
      list.scrollTo({ top: Math.max(top - list.clientHeight / 3, 0) });
    }
  }, [active.group, active.section]);

  // Move the pill under the current item: the section when it has its own row, otherwise its group.
  useLayoutEffect(() => {
    const track = trackRef.current;
    const pill = pillRef.current;
    if (!track || !pill) return;
    const place = () => {
      const item =
        track.querySelector<HTMLElement>('[aria-current="location"]') ?? track.querySelector<HTMLElement>("[data-group-active]");
      if (!item) {
        pill.style.opacity = "0";
        return;
      }
      const box = track.getBoundingClientRect();
      const rect = item.getBoundingClientRect();
      pill.style.opacity = "1";
      pill.style.transform = `translate(${(rect.left - box.left).toFixed(1)}px, ${(rect.top - box.top).toFixed(1)}px)`;
      pill.style.width = `${rect.width.toFixed(1)}px`;
      pill.style.height = `${rect.height.toFixed(1)}px`;
      if (!pill.dataset.ready) requestAnimationFrame(() => (pill.dataset.ready = "1"));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(track);
    return () => observer.disconnect();
  }, [active.group, active.section]);

  return (
    <nav aria-label="Sections" className="min-h-0 flex-1 overflow-y-auto p-2" ref={listRef}>
      <div className="relative isolate" ref={trackRef}>
        <span aria-hidden="true" className="srt-nav-pill" ref={pillRef} />
        <ol className="grid gap-0.5">
          {groups.map((group) => {
            const groupActive = active.group === group.id;
            return (
              <li key={group.id}>
                <a
                  aria-current={groupActive && !active.section ? "location" : undefined}
                  className={cn(
                    "srt-nav-link flex min-h-9 items-center gap-2 rounded-[9px] px-2.5 text-[13px] focus-visible:shadow-[var(--ds-focus-ring)] focus-visible:outline-none",
                    groupActive ? "font-semibold text-[var(--ds-gray-1000)]" : "font-medium text-[var(--ds-gray-900)]",
                  )}
                  data-group-active={groupActive || undefined}
                  href={`#${group.id}`}
                  onClick={(event) => onNavClick(event, group.id)}
                >
                  <span className="truncate">{group.label}</span>
                </a>
                {groupActive && group.sections.length > 1 ? (
                  <ol className="mb-1 ml-[18px] grid gap-0.5 border-l border-[var(--ds-gray-alpha-400)] pl-2">
                    {group.sections.map((section) => {
                      const sectionActive = active.section === section.id;
                      return (
                        <li key={section.id}>
                          <a
                            aria-current={sectionActive ? "location" : undefined}
                            className={cn(
                              "srt-nav-link flex min-h-8 items-center gap-2 rounded-[9px] px-2.5 text-[13px] focus-visible:shadow-[var(--ds-focus-ring)] focus-visible:outline-none",
                              sectionActive ? "font-medium text-[var(--ds-gray-1000)]" : "text-[var(--ds-gray-900)]",
                            )}
                            href={`#${section.id}`}
                            onClick={(event) => onNavClick(event, section.id)}
                          >
                            <span className="truncate">{section.label}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

/** The phone and tablet version: a button naming where you are, opening the full list as a sheet. */
export function SectionSheetNav({ groups }: { groups: readonly SectionNavGroup[] }) {
  const active = useScrollSpy(groups);
  const [open, setOpen] = useState(false);
  const pending = useRef<string | null>(null);
  const group = groups.find((item) => item.id === active.group);
  const section = group?.sections.find((item) => item.id === active.section);
  const label = group ? (section && group.sections.length > 1 ? `${group.label} · ${section.label}` : group.label) : "Sections";

  return (
    <Dialog.Root onOpenChange={setOpen} open={open}>
      <Dialog.Trigger className="flex h-9 min-w-0 cursor-pointer items-center gap-2 rounded-[7px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)] px-3 text-[13px] font-medium text-[var(--ds-gray-1000)] outline-none transition hover:bg-[var(--ds-gray-100)] focus-visible:shadow-[var(--ds-focus-ring)]">
        {group?.number ? <span className="shrink-0 tabular-nums text-[var(--ds-gray-700)]">{group.number}</span> : null}
        <span className="truncate">{label}</span>
        <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--ds-gray-700)]" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]" />
        <Dialog.Content
          className="depth-surface fixed inset-x-2 top-2 z-50 flex max-h-[calc(100dvh-16px)] flex-col overflow-hidden rounded-[10px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)]"
          onCloseAutoFocus={(event) => {
            const id = pending.current;
            if (!id) return;
            event.preventDefault();
            pending.current = null;
            void jumpTo(id);
          }}
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--ds-gray-alpha-400)] px-4 py-3">
            <Dialog.Title className="text-[15px] font-semibold">Sections</Dialog.Title>
            <Dialog.Description className="sr-only">Jump to any part of this page.</Dialog.Description>
            <Dialog.Close aria-label="Close" className="rounded-[6px] p-1.5 text-[var(--ds-gray-700)] hover:bg-[var(--ds-gray-100)]">
              <X aria-hidden="true" className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <nav aria-label="Sections" className="overflow-y-auto p-2">
            <ol className="grid gap-1">
              {groups.map((item) => (
                <li key={item.id}>
                  <a
                    aria-current={active.group === item.id && !active.section ? "location" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-[7px] px-2 text-[14px] hover:bg-[var(--ds-gray-100)]",
                      active.group === item.id ? "font-semibold" : "font-medium",
                    )}
                    href={`#${item.id}`}
                    onClick={(event) => onNavClick(event, item.id, () => { pending.current = item.id; setOpen(false); })}
                  >
                    <ActiveDot on={active.group === item.id} />
                    {item.number ? <span className="w-6 shrink-0 text-[13px] tabular-nums text-[var(--ds-gray-700)]">{item.number}</span> : null}
                    {item.label}
                  </a>
                  {item.sections.length > 1 ? (
                    <ol className="ml-[40px] flex flex-wrap gap-1 pb-1">
                      {item.sections.map((sub) => (
                        <li key={sub.id}>
                          <a
                            aria-current={active.section === sub.id ? "location" : undefined}
                            className={cn(
                              "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--ds-gray-alpha-300)] px-3 text-[13px] hover:bg-[var(--ds-gray-100)]",
                              active.section === sub.id ? "border-[var(--ds-gray-1000)] font-medium" : "text-[var(--ds-gray-900)]",
                            )}
                            href={`#${sub.id}`}
                            onClick={(event) => onNavClick(event, sub.id, () => { pending.current = sub.id; setOpen(false); })}
                          >
                            {sub.label}
                          </a>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </li>
              ))}
            </ol>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ActiveDot({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn("h-1.5 w-1.5 shrink-0 rounded-full transition", on ? "bg-[var(--ds-gray-1000)]" : "bg-transparent")}
    />
  );
}

/**
 * Makes every same-page link (`href="#…"`) go through jumpTo, and lands on the URL's hash after load even
 * when its target sits in a section that mounts later. `fallbacks` maps such ids to the section holding them.
 */
export function InPageLinks({ fallbacks = {} }: { fallbacks?: Readonly<Record<string, string>> }) {
  useEffect(() => {
    const fallbackFor = (id: string) => fallbacks[id];

    const onClick = (event: globalThis.MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href^='#']");
      if (!(link instanceof HTMLAnchorElement)) return;
      const id = decodeURIComponent(link.getAttribute("href")!.slice(1));
      if (!id || (!document.getElementById(id) && !fallbackFor(id))) return;
      event.preventDefault();
      void jumpTo(id, { fallbackId: fallbackFor(id) });
    };

    document.addEventListener("click", onClick);
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash) void jumpTo(hash, { fallbackId: fallbackFor(hash), history: "none" });
    return () => document.removeEventListener("click", onClick);
  }, [fallbacks]);

  return null;
}
