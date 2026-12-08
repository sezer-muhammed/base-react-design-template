"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/cn";

export type CommandMenuItem = {
  /** Words that also find this item. */
  aliases?: readonly string[];
  /** The light behind the item when it is selected (any CSS colour). */
  color?: string;
  description?: string;
  /** A group name; searched, and shown quietly on the right of the selected item. */
  group?: string;
  id: string;
  title: string;
};

/** The default filter: every word of the query appears somewhere in the item; titles that start with it first. */
export function filterCommandItems<T extends CommandMenuItem>(items: readonly T[], query: string): T[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...items];
  const haystack = (item: T) => `${item.title} ${item.description ?? ""} ${item.group ?? ""} ${(item.aliases ?? []).join(" ")}`.toLowerCase();
  const hits = items.filter((item) => words.every((word) => haystack(item).includes(word)));
  const head = words.join(" ");
  return [...hits.filter((item) => item.title.toLowerCase().startsWith(head)), ...hits.filter((item) => !item.title.toLowerCase().startsWith(head))];
}

/**
 * A search field over a short list of commands: type to filter, arrows to move, Enter to run.
 *
 * - `spotlight` (default): one large field and a few results beneath it, no groups or chips; the selected
 *   result glows softly from behind in its own colour.
 * - `sliding`: a calm list under a plain field; the selection is one lit row that springs from item to item.
 *
 * It is a combobox with a listbox (aria-activedescendant), so focus stays in the field. Use it inline or inside a
 * dialog (the Ctrl/Cmd K palette does). Pass `filter` to rank results your own way.
 */
export function CommandMenu<T extends CommandMenuItem>({
  autoFocus,
  className,
  emptyText = "Nothing matches",
  filter = filterCommandItems,
  inputRef,
  items,
  label = "Search commands",
  maxResults = 5,
  onSelect,
  placeholder = "Where to?",
  trailing,
  variant = "spotlight",
}: {
  autoFocus?: boolean;
  className?: string;
  emptyText?: string;
  filter?: (items: readonly T[], query: string) => T[];
  inputRef?: Ref<HTMLInputElement>;
  items: readonly T[];
  /** The field's accessible name. */
  label?: string;
  maxResults?: number;
  onSelect: (item: T) => void;
  placeholder?: string;
  /** Shown at the end of the field (a close button in a dialog, a key hint). */
  trailing?: ReactNode;
  variant?: "spotlight" | "sliding";
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = useMemo(() => filter(items, query).slice(0, maxResults), [filter, items, query, maxResults]);
  const current = Math.min(active, Math.max(results.length - 1, 0));
  const selected = results[current];
  const optionId = (item: T) => `${listId}-${item.id}`;
  const listRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!selected) return;
    document.getElementById(optionId(selected))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  // Sliding: move the lit row under the selected option (no transition on the first paint).
  useLayoutEffect(() => {
    if (variant !== "sliding") return;
    const slide = slideRef.current;
    const list = listRef.current;
    if (!slide || !list) return;
    const option = selected ? document.getElementById(optionId(selected)) : null;
    if (!option) {
      slide.style.opacity = "0";
      return;
    }
    slide.style.opacity = "1";
    slide.style.transform = `translateY(${option.offsetTop}px)`;
    slide.style.height = `${option.offsetHeight}px`;
    slide.style.setProperty("--c", selected?.color ?? "var(--ds-sky-700)");
    if (!slide.dataset.ready) requestAnimationFrame(() => (slide.dataset.ready = "1"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, selected?.id, results.length]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + results.length) % results.length);
    } else if (event.key === "Enter" && selected) {
      event.preventDefault();
      onSelect(selected);
    }
  }

  return (
    <div className={cn("srt-cmd", variant === "sliding" ? "srt-cmd-sliding" : "srt-cmd-spot", className)}>
      <div className="srt-cmd-field">
        <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ds-gray-900)]" />
        <input
          aria-activedescendant={selected ? optionId(selected) : undefined}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={results.length > 0}
          aria-label={label}
          autoComplete="off"
          autoFocus={autoFocus}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          ref={inputRef}
          role="combobox"
          spellCheck={false}
          type="text"
          value={query}
        />
        {trailing}
      </div>
      <div className="srt-cmd-list" ref={listRef}>
        {variant === "sliding" ? <span aria-hidden="true" className="srt-cmd-slide" ref={slideRef} /> : null}
        <div aria-label={label} id={listId} role="listbox">
          {results.map((item, index) => (
            <div
              aria-selected={index === current}
              className="srt-cmd-option"
              id={optionId(item)}
              key={item.id}
              onClick={() => onSelect(item)}
              onPointerMove={() => index !== current && setActive(index)}
              role="option"
              style={{ "--c": item.color ?? "var(--ds-sky-700)" } as CSSProperties}
            >
              <span className="srt-cmd-title">
                <b>{item.title}</b>
                {item.group ? <span className="srt-cmd-group">{item.group}</span> : null}
              </span>
              {item.description ? <span className="srt-cmd-desc">{item.description}</span> : null}
            </div>
          ))}
        </div>
        {results.length ? null : <p className="srt-cmd-empty">{emptyText}</p>}
      </div>
    </div>
  );
}
