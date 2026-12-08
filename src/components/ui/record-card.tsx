import type { ComponentProps, ReactNode } from "react";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * A frosted card for one record: title, a line of description, then whatever the record needs. `tone`
 * ("accent", "warning") adds a line of light along the top edge, never a coloured box. `eyebrow` is still
 * accepted for older call sites and renders as small sans text above the title.
 */
export function RecordCard({
  action,
  children,
  componentId,
  description,
  eyebrow,
  footer,
  title,
  tone,
}: {
  action?: ReactNode;
  children?: ReactNode;
  componentId: string;
  description?: ReactNode;
  eyebrow?: ReactNode;
  footer?: ReactNode;
  title: ReactNode;
  tone?: ComponentProps<typeof Card>["tone"];
}) {
  return (
    <Card data-component-id={componentId} depth="base" id={componentId.toLowerCase()} tone={tone}>
      <CardHeader action={action} className="mb-3">
        {eyebrow ? <div className="text-[12px] text-[var(--ds-gray-900)]">{eyebrow}</div> : null}
        <CardTitle className={eyebrow ? "mt-1" : undefined}>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      {children}
      {footer ? <CardFooter>{footer}</CardFooter> : null}
    </Card>
  );
}
