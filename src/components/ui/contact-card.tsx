"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Magnetic } from "@/components/ui/magnetic";
import { StatusSignal } from "@/components/ui/status-signal";
import { cn } from "@/lib/cn";

/**
 * An invitation to write: a short line, the address as something to click or copy, and the local time where
 * the person is, so a reader knows whether it is a good moment. Frosted, with a slow spectrum glow in the corner
 * (light behind the frost, never behind the text). The time appears after hydration only (it depends on the
 * reader's clock), so the server HTML stays stable. If the clipboard is blocked, Copy opens the mail app.
 */
export function ContactCard({
  actionLabel = "Write an email",
  children,
  className,
  email,
  place,
  timeZone,
  title = "Let's talk",
}: {
  actionLabel?: string;
  /** The invitation, one or two sentences. */
  children: ReactNode;
  className?: string;
  email: string;
  /** Where the person is, e.g. "Pittsburgh, PA". */
  place?: string;
  /** IANA time zone for the local time, e.g. "America/New_York". Without it no time is shown. */
  timeZone?: string;
  title?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    if (!timeZone) return;
    const format = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [timeZone]);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <div className={cn("depth-surface frost relative isolate flex flex-col gap-3.5 overflow-hidden rounded-[14px] border border-[var(--ds-gray-alpha-400)] p-6 sm:p-7", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[30%] -top-[40%] -z-10 aspect-square w-[70%] rounded-full opacity-[0.22] blur-[36px] motion-safe:animate-[srt-spin_18s_linear_infinite]"
        style={{ background: "conic-gradient(from 0deg, hsl(var(--ds-pink-700-value)), hsl(var(--ds-amber-700-value)), hsl(var(--ds-teal-700-value)), hsl(var(--ds-indigo-700-value)), hsl(var(--ds-pink-700-value)))" }}
      />
      <h2 className="text-balance text-[30px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ds-gray-1000)] sm:text-[36px]">{title}</h2>
      <p className="max-w-[34ch] text-[15px] leading-6 text-[var(--ds-gray-900)]">{children}</p>
      <div className="mt-1.5 flex items-center justify-between gap-3 rounded-[10px] border border-[var(--ds-gray-alpha-200)] bg-[var(--ds-background-200)] py-1.5 pl-4 pr-1.5 shadow-[inset_0_1px_2px_rgb(0_0_0_/_0.07)]">
        <a className="truncate text-[16px] font-semibold tracking-[-0.01em] text-[var(--ds-gray-1000)] hover:underline hover:underline-offset-[3px]" href={`mailto:${email}`}>
          {email}
        </a>
        <button
          className="min-h-9 min-w-[76px] shrink-0 cursor-pointer rounded-[8px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] px-3.5 text-[13px] font-semibold text-[var(--ds-gray-1000)] outline-none transition-colors hover:bg-[var(--ds-gray-100)] focus-visible:shadow-[var(--ds-focus-ring)]"
          onClick={copy}
          type="button"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <span aria-live="polite" className="sr-only">{copied ? "Address copied" : ""}</span>
      <div className="mt-1">
        <Magnetic>
          <ButtonLink href={`mailto:${email}`} variant="primary">{actionLabel}</ButtonLink>
        </Magnetic>
      </div>
      {place ? (
        <p className="flex items-center gap-2 text-[13px] tabular-nums text-[var(--ds-gray-900)]">
          <StatusSignal color="var(--ds-green-700)" variant="dot" />
          {place}
          {time ? <> · it&apos;s {time} here</> : null}
        </p>
      ) : null}
    </div>
  );
}
