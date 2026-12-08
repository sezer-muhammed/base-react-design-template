"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { StatePanel, type StateKind, type StateLook } from "@/components/ui/state-panel";
import { cn } from "@/lib/cn";

const states: { id: StateKind; label: string }[] = [
  { id: "empty", label: "Empty" },
  { id: "loading", label: "Loading" },
  { id: "error", label: "Error" },
];

const copy: Record<StateKind, { action: string; body: string; next: StateKind; title: string }> = {
  empty: { action: "Clear search", body: "Nothing matches “webhook”. Try a wider date range.", next: "loading", title: "No results" },
  error: { action: "Try again", body: "The server didn’t answer. Your filters are kept.", next: "loading", title: "Something went wrong" },
  loading: { action: "Cancel", body: "Fetching the last 24 hours.", next: "empty", title: "Loading events" },
};

const looks: { look: StateLook; title: string; summary: string }[] = [
  { look: "skeleton", title: "Breathing skeleton", summary: "The shape of the content stays put and breathes while it loads." },
  { look: "dots", title: "Gathering dots", summary: "Loose dots gather into a ring while loading and scatter on an error." },
  { look: "ferro", title: "Ferrofluid drop", summary: "One drop of ferrofluid breathes when empty, gathers while loading and splits in two on an error." },
];

/** The other looks of a state panel, driven by one Empty / Loading / Error switch. */
export function StateLooks() {
  const [state, setState] = useState<StateKind>("empty");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();

  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + states.length) % states.length;
    setState(states[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <div className="grid gap-3">
      <div aria-label="State" className="inline-flex justify-self-start rounded-full border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] p-0.5" role="tablist">
        {states.map((item, index) => (
          <button
            aria-controls={`${base}-panel`}
            aria-selected={state === item.id}
            className={cn(
              "rounded-full px-3 py-1 text-[12px] text-[var(--ds-gray-900)] outline-none transition-colors focus-visible:shadow-[var(--ds-focus-ring)]",
              state === item.id && "bg-[var(--ds-background-200)] font-medium text-[var(--ds-gray-1000)] shadow-[0_0_0_1px_var(--ds-gray-alpha-400)]",
            )}
            id={`${base}-${item.id}`}
            key={item.id}
            onClick={() => setState(item.id)}
            onKeyDown={(event) => onKey(event, index)}
            ref={(el) => {
              tabs.current[index] = el;
            }}
            role="tab"
            tabIndex={state === item.id ? 0 : -1}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
      <div aria-labelledby={`${base}-${state}`} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" id={`${base}-panel`} role="tabpanel">
        {looks.map(({ look, summary, title }) => (
          <figure className="m-0 grid gap-2" key={look}>
            <StatePanel
              action={
                <Button onClick={() => setState(copy[state].next)} size="sm" type="button" variant="secondary">
                  {copy[state].action}
                </Button>
              }
              body={copy[state].body}
              look={look}
              minHeight={190}
              state={state}
              title={copy[state].title}
            />
            <figcaption className="text-[12px] leading-5 text-[var(--ds-gray-900)]">
              <span className="font-medium text-[var(--ds-gray-1000)]">{title}.</span> {summary}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
