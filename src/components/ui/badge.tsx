import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

type BadgeTone =
  | "amber"
  | "blue"
  | "gray"
  | "green"
  | "red"
  | "teal"
  | "indigo"
  | "orange"
  | "rose"
  | "slate"
  | "sky"
  | "bronze";

// The capsule is always neutral; colour is carried only by the dot and the soft halo around it.
const toneDotColor: Record<BadgeTone, string | null> = {
  amber: "var(--ds-amber-700)",
  blue: "var(--ds-blue-700)",
  gray: null,
  green: "var(--ds-green-700)",
  red: "var(--ds-red-700)",
  teal: "var(--ds-teal-700)",
  indigo: "var(--ds-indigo-700)",
  orange: "var(--ds-orange-700)",
  rose: "var(--ds-pink-700)",
  slate: "var(--ds-slate-700)",
  sky: "var(--ds-sky-700)",
  bronze: "var(--ds-bronze-700)",
};

/**
 * A light capsule: a small frosted capsule that follows the theme. A gray badge is plain; any other tone adds a
 * dot of light and a soft halo of that hue around the capsule. The word stays neutral.
 */
export function Badge({
  children,
  className,
  tone = "gray",
}: {
  children: ReactNode;
  className?: string;
  tone?: BadgeTone;
}) {
  const dotColor = toneDotColor[tone];

  return (
    <span
      className={cn("light-capsule shrink-0", !dotColor && "px-[10px]", className)}
      style={dotColor ? ({ "--c": dotColor } as CSSProperties) : undefined}
    >
      {dotColor ? <span aria-hidden="true" className="light-dot" /> : null}
      {children}
    </span>
  );
}
