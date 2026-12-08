"use client";

import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { initialsOf, nameHue } from "@/lib/name-hue";

/**
 * A stack of round avatars that overlap. Under the pointer or keyboard focus the stack opens up on a spring and
 * the avatar in question lifts; a line below says whose it is (read out politely). Each avatar is a button with
 * the name. Colour is only light: a thin ring and a soft glow in a hue taken from the name; letters stay neutral.
 */
export function AvatarGroup({
  caption,
  className,
  label = "People",
  names,
  size = 34,
}: {
  /** The line under the stack when nobody is pointed at, e.g. "5 following". Defaults to the count. */
  caption?: string;
  className?: string;
  /** Names the group for screen readers. */
  label?: string;
  names: readonly string[];
  size?: number;
}) {
  const [current, setCurrent] = useState<string | null>(null);
  const idle = caption ?? `${names.length} ${names.length === 1 ? "person" : "people"}`;

  return (
    <div className={cn("grid gap-2.5", className)}>
      <div aria-label={label} className="group/stack flex px-1 py-[3px]" role="group">
        {names.map((name, index) => (
          <button
            aria-label={name}
            className={cn(
              "relative grid shrink-0 place-items-center rounded-full bg-[var(--ds-background-100)] font-semibold text-[var(--ds-gray-1000)] outline-none",
              "transition-[margin,translate] duration-700 [transition-timing-function:var(--spring)] motion-reduce:transition-none",
              "hover:z-[1] hover:-translate-y-[3px] focus-visible:z-[1] focus-visible:-translate-y-[3px] focus-visible:outline-2 focus-visible:outline-offset-[5px] focus-visible:outline-[var(--ds-blue-700)]",
              index > 0 && "-ml-2.5 group-focus-within/stack:ml-1 group-hover/stack:ml-1",
            )}
            key={`${name}-${index}`}
            onBlur={() => setCurrent(null)}
            onClick={() => setCurrent(name)}
            onFocus={() => setCurrent(name)}
            onPointerEnter={() => setCurrent(name)}
            onPointerLeave={(event) => {
              if (document.activeElement !== event.currentTarget) setCurrent(null);
            }}
            style={{
              "--c": nameHue(name),
              boxShadow:
                "0 0 0 1.5px color-mix(in srgb, var(--c) 75%, transparent), 0 0 0 3.5px var(--ds-background-100), 0 6px 14px -6px color-mix(in srgb, var(--c) 80%, transparent)",
              fontSize: Math.round(size * 0.37),
              height: size,
              width: size,
            } as CSSProperties}
            type="button"
          >
            <span aria-hidden="true">{initialsOf(name)}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="m-0 min-h-[1.4em] text-[12.5px] text-[var(--ds-gray-900)]">
        {current ?? idle}
      </p>
    </div>
  );
}
