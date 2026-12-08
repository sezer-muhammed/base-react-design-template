import type { HTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const frostCard = "border-[var(--ds-gray-alpha-300)] text-[var(--ds-gray-1000)] hover:border-[var(--ds-gray-alpha-500)]";
// The tone's light: a 2 px line along the top edge with a soft glow of the same hue (--tone).
const toneLine =
  "after:pointer-events-none after:absolute after:inset-x-[18px] after:top-0 after:h-[2px] after:rounded-[2px] after:bg-[var(--tone)] after:opacity-90 after:shadow-[0_0_12px_1px_var(--tone)] after:content-['']";

/**
 * A frosted card: translucent page colour with a soft blur, a hairline rim and rounded corners. Over an empty
 * page it reads as a plain light card; over the living background or a picture it keeps the text readable.
 * A tone is never a coloured box: "accent" and "warning" add a line of light along the top edge (blue, amber).
 */
export const cardVariants = cva(
  "relative overflow-hidden rounded-[12px] border transition",
  {
    defaultVariants: {
      density: "md",
      depth: "base",
      tone: "default",
    },
    variants: {
      density: {
        compact: "p-3",
        md: "p-4",
        spacious: "p-5",
      },
      depth: {
        base: "shadow-[inset_0_1px_0_var(--rim-light),0_1px_2px_rgb(0_0_0_/_0.04)]",
        deep: "depth-surface",
        flat: "shadow-none",
        // Kept for older call sites: a deeper frosted card, no longer the decorative liquid glass.
        glass: "depth-surface",
        lifted:
          "shadow-[inset_0_1px_0_var(--rim-light),0_1px_2px_rgb(0_0_0_/_0.05),0_14px_34px_-22px_rgb(0_0_0_/_0.35)]",
      },
      tone: {
        accent: `frost ${frostCard} ${toneLine} [--tone:var(--ds-blue-700)]`,
        dark: "border-white/15 bg-[var(--ds-gray-1000)] text-[var(--ds-background-100)] hover:border-white/25",
        default: `frost ${frostCard}`,
        frost: `frost ${frostCard}`,
        muted:
          "border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-200)] text-[var(--ds-gray-1000)] hover:border-[var(--ds-gray-alpha-400)]",
        warning: `frost ${frostCard} ${toneLine} [--tone:var(--ds-amber-700)]`,
      },
    },
  },
);

export function Card({
  children,
  className,
  density,
  depth,
  tone,
  ...props
}: HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>) {
  return (
    <div className={cn(cardVariants({ density, depth, tone }), className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  action,
  children,
  className,
}: {
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3 className={cn("text-[15px] font-semibold leading-5", className)}>
      {children}
    </h3>
  );
}

export function CardDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("mt-1 text-[13px] leading-5 text-[var(--ds-gray-900)]", className)}>
      {children}
    </p>
  );
}

export function CardFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "-mx-4 -mb-4 mt-4 border-t border-[var(--ds-gray-alpha-300)] px-4 py-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
