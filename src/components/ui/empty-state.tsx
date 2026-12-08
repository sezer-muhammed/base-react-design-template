import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { StatePanel, type StateKind, type StateLook } from "@/components/ui/state-panel";

/** Real-world empty / error / loading placeholder for content regions.
 *
 * A frosted state panel: a dot of light says the state (neutral, red on an error), and while loading a slow
 * line of light slides back and forth instead of a spinner. `look` picks another way to say the same thing
 * ("skeleton", "dots"; see StatePanel). Distinct from the showroom `StateBlock` tile: this is the primitive
 * you drop into a page when a list is empty, a request fails, or data is loading.
 */
export function EmptyState({
  action,
  body,
  className,
  look,
  title,
  variant = "empty",
}: {
  action?: ReactNode;
  body: string;
  className?: string;
  /** Accepted for older call sites; the dot of light now carries the state, so no icon is drawn. */
  icon?: LucideIcon;
  look?: StateLook;
  title: string;
  /** Which state: empty, error or loading. */
  variant?: StateKind;
}) {
  return <StatePanel action={action} body={body} className={className} look={look} minHeight={220} state={variant} title={title} />;
}
