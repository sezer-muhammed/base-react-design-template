"use client";

import { Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

export type SearchItem = {
  /** A dot of light beside the result (any CSS colour). */
  color?: string;
  description?: string;
  id: string;
  label: string;
};

/** Items whose label or description contains the query (case-insensitive); labels that start with it first. */
export function filterSearchItems<T extends SearchItem>(items: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits = items.filter((item) => `${item.label} ${item.description ?? ""}`.toLowerCase().includes(q));
  return [...hits.filter((item) => item.label.toLowerCase().startsWith(q)), ...hits.filter((item) => !item.label.toLowerCase().startsWith(q))];
}

/** The label with the matching part in bold. */
function Highlight({ query, text }: { query: string; text: string }) {
  const q = query.trim();
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <b className="font-bold text-[var(--ds-gray-1000)]">{text.slice(at, at + q.length)}</b>
      {text.slice(at + q.length)}
    </>
  );
}

/**
 * A search field. Controlled (`value` + `onChange`) or uncontrolled (`defaultValue`); Enter calls `onSubmit`,
 * Escape clears.
 *
 * - `results` (default): a large field that lists live results beneath it as you type, the matching part in
 *   bold, and says how many match ("8 of 48"); a line of light along the field's lower edge grows with the
 *   share that matches. Arrow keys move through the results and Enter picks one (`onSelect`). Pass `items`
 *   (filtered with `filter`, by default label and description) to get the list; without them it is the field
 *   alone.
 * - `frosted`: a quiet frosted field with a key hint while empty (`shortcut`, which also focuses it from
 *   anywhere on the page) and a clear button once there is text.
 */
export function SearchInput<T extends SearchItem = SearchItem>({
  className,
  defaultValue = "",
  filter = filterSearchItems,
  items,
  label,
  maxResults = 5,
  noun = "results",
  onChange,
  onSelect,
  onSubmit,
  placeholder = "Search...",
  shortcut,
  value,
  variant = "results",
}: {
  className?: string;
  defaultValue?: string;
  filter?: (items: readonly T[], query: string) => T[];
  items?: readonly T[];
  /** Accessible name; defaults to the placeholder. */
  label?: string;
  maxResults?: number;
  /** What the items are, for the count and the hint ("runs"). */
  noun?: string;
  onChange?: (query: string) => void;
  onSelect?: (item: T) => void;
  onSubmit?: (query: string) => void;
  placeholder?: string;
  /** `frosted`: a single key shown as a hint that focuses the field when pressed outside a text field (e.g. "/"). */
  shortcut?: string;
  value?: string;
  variant?: "results" | "frosted";
}) {
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;
  const query = controlled ? value : internal;
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const countId = useId();
  const [active, setActive] = useState(-1);

  const hits = useMemo(() => (items ? filter(items, query) : []), [filter, items, query]);
  const shown = hits.slice(0, maxResults);
  const current = active < shown.length ? active : -1;
  const hasQuery = query.trim().length > 0;

  function update(next: string) {
    if (!controlled) setInternal(next);
    setActive(-1);
    onChange?.(next);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (current >= 0 && shown[current]) onSelect?.(shown[current]);
    else onSubmit?.(query.trim());
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && query) {
      event.preventDefault();
      update("");
      return;
    }
    if (!shown.length || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    // Cycle through "no result picked" (the field itself) and each result.
    const slots = shown.length + 1;
    const step = event.key === "ArrowDown" ? 1 : -1;
    setActive(((current + 1 + step + slots) % slots) - 1);
  }

  useEffect(() => {
    if (variant !== "frosted" || !shortcut) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== shortcut || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, variant]);

  const name = label ?? placeholder;

  if (variant === "frosted") {
    return (
      <form className={cn("relative w-full max-w-md", className)} onSubmit={handleSubmit} role="search">
        <div className="srt-search-frost frost">
          <Search aria-hidden="true" className="h-4 w-4 shrink-0" />
          <input
            aria-label={name}
            autoComplete="off"
            className="srt-search-input text-[13.5px]"
            onChange={(event) => update(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            ref={inputRef}
            type="search"
            value={query}
          />
          {query ? (
            <button
              aria-label="Clear search"
              className="srt-alert-x shrink-0"
              onClick={() => {
                update("");
                inputRef.current?.focus();
              }}
              type="button"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          ) : shortcut ? (
            <kbd aria-hidden="true" className="srt-kbd">{shortcut}</kbd>
          ) : null}
        </div>
      </form>
    );
  }

  const total = items?.length ?? 0;
  const share = items && hasQuery && total ? hits.length / total : 0;
  const count = !items ? null : !hasQuery ? `${total} ${noun}` : hits.length ? `${hits.length} of ${total}` : "No match";

  return (
    <form className={cn("relative grid w-full max-w-md gap-2", className)} onSubmit={handleSubmit} role="search">
      <div className="srt-search-bold" data-none={(items && hasQuery && !hits.length) || undefined} style={{ "--share": share } as CSSProperties}>
        <Search aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
        <input
          aria-activedescendant={current >= 0 ? `${listId}-${current}` : undefined}
          aria-autocomplete={items ? "list" : undefined}
          aria-controls={items ? listId : undefined}
          aria-describedby={count ? countId : undefined}
          aria-expanded={items ? shown.length > 0 : undefined}
          aria-label={name}
          autoComplete="off"
          className="srt-search-input text-[16px] font-medium"
          onChange={(event) => update(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          ref={inputRef}
          role={items ? "combobox" : undefined}
          type="search"
          value={query}
        />
        {count ? (
          <span aria-live="polite" className="shrink-0 text-[12px] tabular-nums text-[var(--ds-gray-900)]" id={countId}>
            {count}
          </span>
        ) : null}
        <span aria-hidden="true" className="srt-search-light" />
      </div>
      {items ? (
        <div className="srt-search-results">
          <ul aria-label={name} id={listId} role="listbox">
            {shown.map((item, index) => (
              <li
                aria-selected={index === current}
                className="srt-search-result"
                id={`${listId}-${index}`}
                key={item.id}
                onClick={() => onSelect?.(item)}
                onPointerMove={() => index !== current && setActive(index)}
                role="option"
              >
                {item.color ? <span aria-hidden="true" className="srt-tip-anchor h-[7px] w-[7px] shrink-0 rounded-full" style={{ "--c": item.color } as CSSProperties} /> : null}
                <span className="min-w-0 truncate">
                  <Highlight query={query} text={item.label} />
                </span>
                {item.description ? <span className="ml-auto shrink-0 text-[12px] text-[var(--ds-gray-900)]">{item.description}</span> : null}
              </li>
            ))}
          </ul>
          <p className="srt-search-more">
            {!hasQuery
              ? `Type to filter ${total} ${noun}`
              : !hits.length
                ? "Nothing matches; try fewer letters"
                : hits.length > shown.length
                  ? `and ${hits.length - shown.length} more`
                  : null}
          </p>
        </div>
      ) : null}
    </form>
  );
}
