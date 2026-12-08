"use client";

import { useState, type ReactNode } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/toggle";
import { chartDatasetOptions, type ChartDataset } from "@/data/showroom-chart-samples";

/** The dataset a chart section shows; every section starts with the birds. */
export function useChartDataset() {
  return useState<ChartDataset>("birds");
}

/** A short line above a chart section that swaps every chart in it to the other dataset. */
export function DatasetSwitch({ onChange, value }: { onChange: (next: ChartDataset) => void; value: ChartDataset }) {
  return (
    <div className="frost-ground frost-hug flex flex-wrap items-center gap-2 text-[13px] text-[var(--ds-gray-900)]">
      <span>Same charts, other data:</span>
      <Segmented onChange={onChange} options={chartDatasetOptions} value={value} />
    </div>
  );
}

/** One chart on a frosted card, with a plain title and a sentence about what it shows. */
export function ChartDemo({
  children,
  description,
  id,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  id?: string;
  title: string;
}) {
  return (
    <Card className="min-w-0" density="spacious" id={id} tone="frost">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      {children}
    </Card>
  );
}
