import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A neutral frosted tag that follows the theme: light frost by day, dark frost at night, a thin rim and a
 * small shadow. It looks the same on the page and over a picture, where the frost keeps the word readable.
 */
export function GlassTag({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
  /** Accepted for backwards compatibility; the tag now always follows the theme. */
  tone?: "dark" | "light";
}) {
  return <span className={cn("frost-tag", className)}>{children}</span>;
}
