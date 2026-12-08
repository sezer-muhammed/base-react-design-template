import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type DetailItem = {
  label: ReactNode;
  value: ReactNode;
  /** A dot of light before the value, e.g. var(--ds-green-700) for "Healthy". The value still says it. */
  color?: string;
};

/**
 * Key and value pairs of one record, with no boxes around them.
 * - "grid" (default): a small muted label on top, the value larger below, in two columns (one on phones).
 * - "ruled": one row per pair, label left and value right, thin lines between rows.
 * Values use tabular numbers so times and counts line up. Both are a real <dl>.
 */
export type DetailListVariant = "grid" | "ruled";

export function DetailList({
  className,
  columns = 2,
  items,
  variant = "grid",
}: {
  className?: string;
  /** Grid only: columns from the small breakpoint up. */
  columns?: 1 | 2 | 3;
  items: readonly DetailItem[];
  variant?: DetailListVariant;
}) {
  if (variant === "ruled") {
    return (
      <dl className={cn("m-0 grid content-start text-[13px]", className)}>
        {items.map((item, index) => (
          <div
            className="flex items-baseline justify-between gap-3 border-t border-[var(--ds-gray-alpha-300)] py-[7px] first:border-t-0 first:pt-0 last:pb-0"
            key={index}
          >
            <dt className="text-[var(--ds-gray-900)]">{item.label}</dt>
            <dd className="m-0 inline-flex items-center gap-1.5 text-right font-medium text-[var(--ds-gray-1000)] [font-variant-numeric:tabular-nums]">
              <Light color={item.color} />
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <dl
      className={cn(
        "m-0 grid grid-cols-1 content-start gap-x-4 gap-y-3.5",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-3",
        className,
      )}
    >
      {items.map((item, index) => (
        <div className="min-w-0" key={index}>
          <dt className="text-[12px] text-[var(--ds-gray-900)]">{item.label}</dt>
          <dd className="m-0 mt-0.5 flex min-w-0 items-center gap-1.5 text-[15px] font-medium leading-5 text-[var(--ds-gray-1000)] [font-variant-numeric:tabular-nums]">
            <Light color={item.color} />
            <span className="min-w-0 break-words">{item.value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Light({ color }: { color?: string }) {
  if (!color) return null;
  return <span aria-hidden="true" className="light-dot" style={{ "--c": color } as CSSProperties} />;
}
