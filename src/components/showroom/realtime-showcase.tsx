"use client";

import { LiveTrainingShowcase } from "@/components/showroom/live-training-showcase";
import { RealtimeShelf } from "@/components/showroom/runtime-shelves";

/** The event stream shelf and the live training terminal. */
export function RealtimeShowcase() {
  return (
    <div className="space-y-4">
      <RealtimeShelf />
      <LiveTrainingShowcase />
    </div>
  );
}
