"use client";

import { Toggle, type ToggleVariant } from "@/components/ui/toggle";

/** A switch inside a table cell or a compact row: the liquid Toggle, with a quiet default name. */
export function ToggleCell({
  checked,
  label = "Enabled",
  onChange,
  variant = "liquid",
}: {
  checked: boolean;
  /** What the switch turns on, for screen readers ("Audit logging"). */
  label?: string;
  onChange: () => void;
  /** "liquid" (default) or "word" (On / Off written in the track). */
  variant?: Exclude<ToggleVariant, "row">;
}) {
  return <Toggle checked={checked} label={label} onChange={() => onChange()} variant={variant} />;
}
