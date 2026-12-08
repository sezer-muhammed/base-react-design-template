import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatePanel, type StateLook } from "@/components/ui/state-panel";

/**
 * A state tile (empty, loading, error) built on StatePanel. `color` is the state's light; `loading` swaps the
 * action for the sliding light line. A string `action` becomes a small secondary button; pass an element
 * (a Button or ButtonLink) to wire it yourself. `children` sit in the top-right corner.
 */
export function StateBlock({
  action,
  children,
  color,
  componentId,
  description,
  loading = false,
  look,
  title,
}: {
  action?: ReactNode;
  children?: ReactNode;
  color: string;
  componentId: string;
  description: string;
  /** Accepted for older call sites; the dot of light now carries the state, so no icon is drawn. */
  icon?: LucideIcon;
  loading?: boolean;
  look?: StateLook;
  title: string;
}) {
  const button =
    action == null || loading ? null : typeof action === "string" ? (
      <Button size="sm" type="button" variant="secondary">
        {action}
      </Button>
    ) : (
      action
    );

  return (
    <div className="h-full" data-component-id={componentId} id={componentId.toLowerCase()}>
      <StatePanel
        action={button}
        body={description}
        className="h-full"
        color={color === "var(--ds-gray-1000)" ? undefined : color}
        corner={children}
        look={look}
        minHeight={220}
        state={loading ? "loading" : color === "var(--ds-red-700)" ? "error" : "empty"}
        title={title}
      />
    </div>
  );
}
