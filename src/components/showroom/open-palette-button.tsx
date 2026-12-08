"use client";

import { Command } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { commandPaletteOpenEvent } from "@/config/events";

/** Opens the Ctrl/Cmd K palette from a server-rendered part of the page. */
export function OpenPaletteButton({ children }: { children: ReactNode }) {
  return (
    <Button icon={Command} onClick={() => window.dispatchEvent(new Event(commandPaletteOpenEvent))} type="button" variant="secondary">
      {children}
    </Button>
  );
}
