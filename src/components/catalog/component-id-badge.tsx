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
        "inline-flex h-6 shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-[8px] border bg-[var(--ds-background-100)] text-[12px] font-normal text-[var(--ds-gray-900)] [font-variant-numeric:tabular-nums]",
        "outline-none transition-[opacity,max-width,padding,border-color,color] duration-[250ms,600ms,600ms,250ms,200ms] [transition-timing-function:ease,var(--spring),var(--spring),ease,ease] hover:text-[var(--ds-gray-1000)] focus-visible:shadow-[var(--ds-focus-ring)] motion-reduce:transition-none",
        // Hidden until its card is hovered or it has focus, and folded to no width so it leaves no gap beside the
        // header's other items; shown on screens that cannot hover.
        "max-w-0 border-transparent px-0 opacity-0",
        "focus-visible:max-w-48 focus-visible:border-[var(--ds-gray-alpha-300)] focus-visible:px-2 focus-visible:opacity-100",
        "[@media(hover:none)]:max-w-48 [@media(hover:none)]:border-[var(--ds-gray-alpha-300)] [@media(hover:none)]:px-2 [@media(hover:none)]:opacity-100",
        (near || copied) && "max-w-48 border-[var(--ds-gray-alpha-300)] px-2 opacity-100",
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
