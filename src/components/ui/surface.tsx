import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SurfaceTone = "flat" | "raised" | "sunken" | "frost";

const toneClasses: Record<SurfaceTone, string> = {
  // Translucent and blurred: for content over a living background or any picture behind the page.
  frost: "depth-surface frost border-[var(--ds-gray-alpha-400)]",
  flat: "border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)]",
  raised:
    "depth-surface border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)]",
  sunken:
    "border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-200)] shadow-[inset_0_1px_2px_#0000000a]",
};

export function Surface({
  children,
  className,
  tone = "raised",
  ...props
}: HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  className?: string;
  tone?: SurfaceTone;
}) {
  return (
    <section
      className={cn("rounded-[8px] border", toneClasses[tone], className)}
      {...props}
    >
      {children}
    </section>
  );
}

/**
 * Section heading for product surfaces: sans title, optional summary and action.
 * There is deliberately no mono "eyebrow" label here — mono section labels are
 * catalog chrome (see `components/catalog/catalog-label`).
 */
export function SectionHeader({
  action,
  title,
  summary,
}: {
  action?: ReactNode;
  title: string;
  summary?: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[var(--ds-gray-alpha-400)] p-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-[18px] font-semibold leading-6 text-[var(--ds-gray-1000)]">
          {title}
        </h2>
        {summary ? (
          <p className="mt-1 max-w-2xl text-[13px] leading-5 text-[var(--ds-gray-900)]">
            {summary}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}
