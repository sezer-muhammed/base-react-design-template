"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/**
 * The transform that puts the dialog box exactly over the button that opened it (origin top left), so the
 * window can grow out of the button and shrink back into it.
 */
function morphFrom(dialog: HTMLElement, trigger: HTMLElement) {
  const d = dialog.getBoundingClientRect();
  const b = trigger.getBoundingClientRect();
  if (!d.width || !d.height || !b.width) return null;
  return `translate(${(b.left - d.left).toFixed(1)}px, ${(b.top - d.top).toFixed(1)}px) scale(${(b.width / d.width).toFixed(4)}, ${(b.height / d.height).toFixed(4)})`;
}

/**
 * A Radix dialog window, opaque, with light leaking softly from behind it. It is born from the button that
 * opened it: the button grows into the window (its contents fade in once it has room) and the window folds back
 * into the button when it closes. Radix keeps the focus trap, Escape, the outside click and returning focus to
 * the button. With no trigger to grow from (opened from code) it simply settles in; under reduced motion it
 * appears and disappears without moving. Use inside `Dialog.Portal`, after the overlay (`.srt-veil`).
 */
export function DialogFrame({
  children,
  className,
  description,
  footer,
  title,
}: {
  children?: ReactNode;
  className?: string;
  description?: ReactNode;
  footer?: ReactNode;
  title: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Before the first paint: find the trigger (Radix points it at this content with aria-controls), measure
  // both, and only then switch the morph on. Keep it current while the page scrolls under the dialog, so
  // closing folds back to wherever the button is now.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = dialog.id ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(dialog.id)}"]`) : null;
    if (!trigger) {
      dialog.dataset.morph = "none";
      return;
    }
    const update = () => {
      const from = morphFrom(dialog, trigger);
      if (from) dialog.style.setProperty("--morph-from", from);
    };
    update();
    dialog.dataset.morph = dialog.style.getPropertyValue("--morph-from") ? "button" : "none";
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <Dialog.Content
      className={cn(
        "srt-window light-leak fixed left-1/2 top-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[16px] p-5",
        className,
      )}
      ref={ref}
    >
      <div className="flex items-start justify-between gap-3">
        <Dialog.Title className="text-[16px] font-semibold leading-6">{title}</Dialog.Title>
        <Dialog.Close aria-label="Close" className="srt-alert-x -mr-1.5 -mt-0.5 shrink-0">
          <X aria-hidden="true" className="h-4 w-4" />
        </Dialog.Close>
      </div>
      {description ? (
        <Dialog.Description className="mt-1 text-[13px] leading-5 text-[var(--ds-gray-900)]">
          {description}
        </Dialog.Description>
      ) : null}
      {children}
      {footer ? <div className="mt-5 flex justify-end gap-2">{footer}</div> : null}
    </Dialog.Content>
  );
}

export function DefaultDialogFooter() {
  return (
    <>
      <Dialog.Close asChild>
        <Button type="button" variant="secondary">
          Cancel
        </Button>
      </Dialog.Close>
      <Dialog.Close asChild>
        <Button type="button" variant="primary">
          Confirm
        </Button>
      </Dialog.Close>
    </>
  );
}
