"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Command, X } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CommandMenu } from "@/components/ui/command-menu";
import { commandPaletteOpenEvent } from "@/config/events";
import { cn } from "@/lib/cn";
import { jumpTo, pulse } from "@/lib/in-page-navigation";

const MAX_RESULTS = 12;

/** One place on the page the palette can jump to. */
export type CommandItem = {
  aliases?: readonly string[];
  /** The element id to land on. */
  anchor: string;
  color: string;
  description: string;
  /** Where to land first when `anchor` is inside content that has not mounted yet (a lazy section). */
  fallbackId?: string;
  /** Group label shown on the right of each result. */
  group: string;
  id: string;
  name: string;
};

/**
 * Ctrl/Cmd K: search the items and jump to one on this page, in the spotlight CommandMenu (one large field, the
 * selected result lit from behind in its colour). With an empty query it lists the first items in order, so put
 * the page's sections first.
 */
export function ComponentCommandPalette({ items }: { items: readonly CommandItem[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingJump = useRef<CommandItem | null>(null);
  const [open, setOpen] = useState(false);
  const menuItems = useMemo(() => items.map((item) => ({ ...item, title: item.name })), [items]);

  useEffect(() => {
    function onOpenCommandPalette() {
      setOpen(true);
    }

    function onKeyDown(event: globalThis.KeyboardEvent) {
      const key = event.key.toLowerCase();

      if ((event.ctrlKey || event.metaKey) && key === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }

    window.addEventListener(commandPaletteOpenEvent, onOpenCommandPalette);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener(commandPaletteOpenEvent, onOpenCommandPalette);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    window.setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  // Hide the floating launcher once the footer is in view so it never
  // overlaps the footer; the footer carries its own launcher instead.
  const [footerVisible, setFooterVisible] = useState(false);
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setFooterVisible(entry.isIntersecting),
      { rootMargin: "0px 0px -8px 0px" },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  function openItem(item: CommandItem) {
    pendingJump.current = item;
    setOpen(false);
  }

  // Jump once the dialog has closed and given focus back, so returning focus cannot pull the page around.
  function onCloseAutoFocus(event: Event) {
    const item = pendingJump.current;
    if (!item) return;
    event.preventDefault();
    pendingJump.current = null;
    void jumpTo(item.anchor, { fallbackId: item.fallbackId }).then((element) => {
      if (element) pulse(element);
    });
  }

  return (
    <>
      <button
        aria-hidden={footerVisible}
        aria-label="Open component command palette"
        className={cn(
          "depth-surface fixed bottom-3 right-3 z-30 hidden h-9 items-center gap-2 rounded-[7px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)] px-2.5 text-[12px] font-medium text-[var(--ds-gray-1000)] transition duration-200 hover:bg-[var(--ds-gray-100)] md:inline-flex",
          footerVisible
            ? "pointer-events-none translate-y-2 opacity-0"
            : "translate-y-0 opacity-100",
        )}
        onClick={() => setOpen(true)}
        tabIndex={footerVisible ? -1 : undefined}
        type="button"
      >
        <Command aria-hidden="true" className="h-4 w-4 text-[var(--ds-gray-700)]" />
        <span className="text-[12px] font-medium text-[var(--ds-gray-700)]">Ctrl K</span>
      </button>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="srt-veil fixed inset-0 z-40" />
          <Dialog.Content
            aria-describedby={undefined}
            className="srt-palette fixed left-1/2 top-[10vh] z-50 w-[min(680px,calc(100vw-24px))] -translate-x-1/2"
            onCloseAutoFocus={onCloseAutoFocus}
          >
            <Dialog.Title className="sr-only">Jump to a section or component</Dialog.Title>
            <CommandMenu
              emptyText="Nothing on this page matches"
              filter={getResults}
              inputRef={inputRef}
              items={menuItems}
              label="Search sections and components"
              maxResults={MAX_RESULTS}
              onSelect={openItem}
              placeholder="Search sections, components, docs…"
              trailing={
                <Dialog.Close aria-label="Close" className="srt-alert-x shrink-0">
                  <X aria-hidden="true" className="h-4 w-4" />
                </Dialog.Close>
              }
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function getResults<T extends CommandItem>(items: readonly T[], query: string): T[] {
  const needle = normalize(query);

  if (!needle) {
    return items.slice(0, MAX_RESULTS);
  }

  return items
    .map((item) => ({
      item,
      score: scoreItem(item, needle),
    }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((result) => result.item);
}

function scoreItem(item: CommandItem, needle: string) {
  const id = normalize(item.id);
  const name = normalize(item.name);
  const section = normalize(item.group);
  const text = normalize(
    `${item.id} ${item.name} ${item.group} ${item.description} ${(item.aliases ?? []).join(" ")}`,
  );

  if (id === needle) {
    return 100;
  }

  if (id.startsWith(needle)) {
    return 80;
  }

  if (name.startsWith(needle)) {
    return 60;
  }

  if (section.startsWith(needle)) {
    return 40;
  }

  if (text.includes(needle)) {
    return 20;
  }

  return 0;
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}
