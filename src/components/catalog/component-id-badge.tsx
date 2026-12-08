"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The catalog ID of a showroom component ("CARD-01"). It stays out of sight until its card or panel (the
 * nearest `[data-component-id]`, else the nearest section or article) is under the pointer, or until the
 * button itself gets keyboard focus; it is always in the tab order. Clicking copies the ID. On touch screens,
 * where nothing hovers, it is simply shown.
 */
export function ComponentIdBadge({ className, id }: { className?: string; id: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [near, setNear] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const button = ref.current;
    const host = button?.parentElement?.closest("[data-component-id]") ?? button?.closest("section, article");
    if (!host) return;
    const enter = () => setNear(true);
    const leave = () => setNear(false);
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 1600);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(id);
      ok = true;
    } catch {
      ok = false;
    }
    setMessage(ok ? "Copied" : "Copy failed");
  }

  const copied = message !== "";

  return (
    <button
      aria-label={`Copy component ID ${id}`}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] px-2 text-[12px] font-normal text-[var(--ds-gray-900)] [font-variant-numeric:tabular-nums]",
        "outline-none transition-[opacity,translate,color] duration-[250ms,600ms,200ms] [transition-timing-function:ease,var(--spring),ease] hover:text-[var(--ds-gray-1000)] focus-visible:shadow-[var(--ds-focus-ring)]",
        // Hidden until its card is hovered or it has focus; shown on screens that cannot hover.
        "translate-x-1 opacity-0 focus-visible:translate-x-0 focus-visible:opacity-100 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100",
        (near || copied) && "translate-x-0 opacity-100",
        className,
      )}
      data-id-chip=""
      onClick={copy}
      ref={ref}
      type="button"
    >
      {copied ? (
        <>
          <Check aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{message}</span>
        </>
      ) : (
        <>
          <span>{id}</span>
          <Copy aria-hidden="true" className="h-3.5 w-3.5" />
        </>
      )}
      <span aria-live="polite" className="sr-only">
        {message}
      </span>
    </button>
  );
}
