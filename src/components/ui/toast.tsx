"use client";

import * as RadixToast from "@radix-ui/react-toast";
import { X } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(reducedMotionQuery);
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/** Wrap the part of the app that shows toasts once; the stack appears at the lower right (swipe right to close). */
export function ToastProvider({ children, label = "Notifications" }: { children: ReactNode; label?: string }) {
  return (
    <RadixToast.Provider label={label} swipeDirection="right">
      {children}
      <RadixToast.Viewport className="srt-toast-viewport" />
    </RadixToast.Provider>
  );
}

type ToastProps = {
  /** A text button inside the toast ("Undo"); `altText` says how to do the same without the toast. */
  action?: { altText: string; label: string; onClick: () => void };
  className?: string;
  /** The dot's colour (any CSS colour). */
  color?: string;
  description?: ReactNode;
  /** Milliseconds a countdown toast stays (default 6000). */
  duration?: number;
  onOpenChange?: (open: boolean) => void;
  open: boolean;
  title: ReactNode;
  /**
   * `countdown` (default): a toast at the lower right whose bottom edge is a line of light that shortens as its
   * time runs out; pointing at it or focusing it pauses the line and says so. Under reduced motion it stays
   * until closed. `inline`: no card and no timer, one status line (a dot, a bold word, a few words) where the
   * eye already is, e.g. beside a Save button; its dot blooms once when the message changes.
   */
  variant?: "countdown" | "inline";
};

export function Toast(props: ToastProps) {
  return props.variant === "inline" ? <InlineToast {...props} /> : <CountdownToast {...props} />;
}

function CountdownToast({ action, className, color = "var(--ds-green-700)", description, duration = 6000, onOpenChange, open, title }: ToastProps) {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const style = { "--toast-c": color, "--toast-ms": `${duration}ms` } as CSSProperties;

  return (
    <RadixToast.Root
      className={cn("srt-toast frost", className)}
      data-paused={paused || undefined}
      duration={reduced ? Infinity : duration}
      onOpenChange={(next) => {
        if (next) setPaused(false);
        onOpenChange?.(next);
      }}
      onPause={() => setPaused(true)}
      onResume={() => setPaused(false)}
      open={open}
      style={style}
    >
      <span aria-hidden="true" className="srt-toast-dot" />
      <div className="min-w-0 flex-1">
        <RadixToast.Title className="text-[13.5px] font-semibold leading-5 text-[var(--ds-gray-1000)]">{title}</RadixToast.Title>
        {description ? (
          <RadixToast.Description className="text-[12.5px] leading-5 text-[var(--ds-gray-900)]">{description}</RadixToast.Description>
        ) : null}
        {action ? (
          <RadixToast.Action altText={action.altText} asChild>
            <button className="srt-text-action mt-1.5" onClick={action.onClick} type="button">
              {action.label}
            </button>
          </RadixToast.Action>
        ) : null}
        <p aria-hidden="true" className="srt-toast-paused">
          {paused && !reduced ? "Paused while you read" : ""}
        </p>
      </div>
      <RadixToast.Close aria-label="Close" className="srt-toast-x">
        <X aria-hidden="true" className="h-3.5 w-3.5" />
      </RadixToast.Close>
      {reduced ? null : <span aria-hidden="true" className="srt-toast-line" />}
    </RadixToast.Root>
  );
}

function InlineToast({ className, color = "var(--ds-green-700)", description, open, title }: ToastProps) {
  return (
    <p className={cn("srt-inline-status", className)} role="status">
      {open ? (
        <span className="inline-flex items-center gap-2" key={`${String(title)}|${String(description)}`}>
          <span aria-hidden="true" className="srt-inline-dot" style={{ "--toast-c": color } as CSSProperties} />
          <span>
            <b className="font-semibold text-[var(--ds-gray-1000)]">{title}</b>
            {description ? <> · {description}</> : null}
          </span>
        </span>
      ) : null}
    </p>
  );
}
