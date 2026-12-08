/**
 * Catalog chrome — CATALOG-ONLY.
 *
 * Mono, uppercase section labels ("S-01", "01 / Foundation", "Color tokens")
 * exist to name the sections of this template's own catalog and showroom.
 * They are documentation, not product UI, so they live here and nowhere else:
 *
 * - Only catalog/documentation code may import this module:
 *   `src/app/(catalog)/**`, `src/app/components/**`, `src/app/showroom/**`,
 *   `src/components/catalog/**`, `src/components/showroom/**`,
 *   `src/components/docs/**`.
 * - Product pages (`/`, `/overview`, `/examples`, the site shell) and the
 *   reusable primitives in `src/components/ui/**` never render mono section
 *   labels. A small heading there uses normal sans text from
 *   `components/ui/typography` (no mono, no forced uppercase).
 *
 * `npm run check:labels` (scripts/check-catalog-labels.mjs) enforces this.
 */
import type { ReactNode } from "react";
import { Surface, type SurfaceTone } from "@/components/ui/surface";
import { cn } from "@/lib/cn";

/** Class strings for catalog-only mono labels. */
export const catalogLabelText = {
  base: "font-mono text-[11px] uppercase tracking-normal text-[var(--ds-gray-700)]",
  lg: "font-mono text-[12px] uppercase tracking-normal text-[var(--ds-gray-700)]",
} as const;

export function CatalogLabel({
  as: Tag = "p",
  children,
  className,
  size = "base",
}: {
  as?: "p" | "span" | "div";
  children: ReactNode;
  className?: string;
  size?: keyof typeof catalogLabelText;
}) {
  return <Tag className={cn(catalogLabelText[size], className)}>{children}</Tag>;
}

/**
 * Catalog counterpart of `SectionHeader` from `components/ui/surface`: the same
 * header layout with a mono catalog label above the title.
 */
export function CatalogSectionHeader({
  action,
  label,
  summary,
  title,
}: {
  action?: ReactNode;
  label?: string;
  summary?: string;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[var(--ds-gray-alpha-400)] p-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {label ? <CatalogLabel className="mb-1">{label}</CatalogLabel> : null}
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

/**
 * Catalog counterpart of `DataPanel` from `components/ui/data-panel`: Surface +
 * CatalogSectionHeader + content.
 */
export function CatalogPanel({
  action,
  children,
  className,
  componentId,
  contentClassName,
  id,
  label,
  padded = false,
  summary,
  title,
  tone = "flat",
}: {
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  componentId?: string;
  contentClassName?: string;
  id?: string;
  label?: string;
  padded?: boolean;
  summary?: string;
  title: string;
  tone?: SurfaceTone;
}) {
  return (
    <Surface
      className={cn("overflow-hidden", className)}
      data-component-id={componentId}
      id={id}
      tone={tone}
    >
      <CatalogSectionHeader action={action} label={label} summary={summary} title={title} />
      <div className={cn(padded && "p-3", contentClassName)}>{children}</div>
    </Surface>
  );
}
