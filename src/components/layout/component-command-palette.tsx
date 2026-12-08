"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Command, Search, X } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { KeyboardEvent } from "react";
import { StatusSignal } from "@/components/ui/status-signal";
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
 * Ctrl/Cmd K: search the items and jump to one on this page. With an empty query it lists the first items in
 * order, so put the page's sections first.
 */
export function ComponentCommandPalette({ items }: { items: readonly CommandItem[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingJump = useRef<CommandItem | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const results = useMemo(() => getResults(items, query), [items, query]);
  const selectedItem = results[activeIndex] ?? results[0];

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
    setQuery("");
    setActiveIndex(0);
    void jumpTo(item.anchor, { fallbackId: item.fallbackId }).then((element) => {
      if (element) pulse(element);
    });
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((value) => (value + 1) % Math.max(results.length, 1));
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((value) =>
        value === 0 ? Math.max(results.length - 1, 0) : value - 1,
      );
    }

    if (event.key === "Enter" && selectedItem) {
      event.preventDefault();
      openItem(selectedItem);
    }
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
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]" />
          <Dialog.Content onCloseAutoFocus={onCloseAutoFocus} className="depth-surface fixed left-1/2 top-[10vh] z-50 w-[min(760px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden rounded-[8px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)]">
            <Dialog.Title className="sr-only">Component command palette</Dialog.Title>
            <div className="flex items-center gap-3 border-b border-[var(--ds-gray-alpha-400)] px-3 py-3">
              <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ds-gray-700)]" />
              <input
                aria-activedescendant={selectedItem ? `command-result-${selectedItem.id}` : undefined}
                aria-controls="component-command-results"
                aria-label="Search sections and components"
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[var(--ds-gray-700)]"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder="Search sections, components, docs…"
                ref={inputRef}
                value={query}
              />
              <kbd className="hidden h-6 items-center rounded-[5px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-200)] px-2 font-sans text-[11px] font-medium text-[var(--ds-gray-700)] sm:inline-flex">
                Enter
              </kbd>
              <Dialog.Close className="rounded-[5px] p-1 text-[var(--ds-gray-700)] hover:bg-[var(--ds-gray-100)]">
                <X aria-hidden="true" className="h-4 w-4" />
              </Dialog.Close>
            </div>

            <div
              className="max-h-[min(640px,70vh)] overflow-y-auto p-2"
              id="component-command-results"
              role="listbox"
            >
              {results.length ? (
                results.map((item, index) => (
                  <button
                    aria-selected={index === activeIndex}
                    className={cn(
                      "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[7px] border px-3 py-2.5 text-left transition",
                      index === activeIndex
                        ? "border-[var(--ds-gray-1000)] bg-[var(--ds-gray-100)]"
                        : "border-transparent hover:bg-[var(--ds-gray-100)]",
                    )}
                    id={`command-result-${item.id}`}
                    key={item.id}
                    onClick={() => openItem(item)}
                    onMouseEnter={() => setActiveIndex(index)}
                    role="option"
                    type="button"
                  >
                    <span className="min-w-0">
                      <span className="flex min-w-0 flex-wrap items-center gap-2">
                        <StatusSignal color={item.color} variant="dot" />
                        <span className="truncate text-[14px] font-semibold">
                          {item.name}
                        </span>
                        <span className="inline-flex h-6 items-center rounded-[5px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-200)] px-2 text-[12px] font-medium text-[var(--ds-gray-800)]">
                          {item.id}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-[12px] leading-5 text-[var(--ds-gray-800)]">
                        {item.description}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-[12px] text-[var(--ds-gray-700)] sm:inline">
                        {item.group}
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 text-[var(--ds-gray-700)]"
                      />
                    </span>
                  </button>
                ))
              ) : (
                <div className="grid min-h-32 place-items-center rounded-[7px] border border-dashed border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-200)] text-center">
                  <p className="text-[13px] text-[var(--ds-gray-700)]">
                    Nothing on this page matches
                  </p>
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function getResults(items: readonly CommandItem[], query: string) {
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
