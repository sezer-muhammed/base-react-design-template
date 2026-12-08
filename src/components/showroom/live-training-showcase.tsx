"use client";

import { useRef } from "react";
import { Surface } from "@/components/ui/surface";
import { useOnScreen } from "@/components/ui/charts/chart-kit";
import { LiveTrainingTerminal, useSimulatedTraining } from "@/components/ui/live-training-terminal";
import { CatalogSectionHeader } from "@/components/catalog/catalog-label";

// Live demo of the LiveTrainingTerminal card, driven by useSimulatedTraining (no backend). The simulation
// holds still while the card is off screen or the tab is hidden.
export function LiveTrainingShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const live = useSimulatedTraining({ running: onScreen });
  return (
    <Surface tone="raised" className="overflow-hidden">
      <CatalogSectionHeader
        label="Realtime / Job"
        title="Live training terminal"
        summary="A frosted card for a long-running job: is it healthy, and when does it finish? One dot of light says the verdict; loss, speed and the finish time read as plain numbers, and the raw output line stays as it came."
      />
      <div className="max-w-[560px] p-4" ref={ref}>
        <LiveTrainingTerminal host="trainer@gpu0" live={live} title="resnet-50 · run 14" />
      </div>
    </Surface>
  );
}
