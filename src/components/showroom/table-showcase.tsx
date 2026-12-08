"use client";

import { CatalogSectionHeader } from "@/components/catalog/catalog-label";
import { NestedHierarchyTable, OperationTable } from "@/components/showroom/interactive-tables";
import { StatusSignal } from "@/components/ui/status-signal";
import { Surface } from "@/components/ui/surface";
import { ComponentIdBadge } from "@/components/catalog/component-id-badge";

/** The hierarchy table and the dense operations table. */
export function TableShowcase() {
  return (
    <div className="space-y-3">
      <Surface className="overflow-hidden" data-component-id="TABLE-01" id="table-01-nested-hierarchy" tone="flat">
        <CatalogSectionHeader
          action={
            <>
              <ComponentIdBadge id="TABLE-01" />
              <StatusSignal color="var(--ds-blue-700)" variant="pill">nested</StatusSignal>
            </>
          }
          label="Hierarchy table"
          summary="Expandable rows for taxonomy, folders, routes, permissions, or any parent-child record set."
          title="Nested hierarchy table"
        />
        <NestedHierarchyTable />
      </Surface>
      <Surface className="overflow-hidden" data-component-id="TABLE-02" id="table-02-operations" tone="flat">
        <CatalogSectionHeader
          action={
            <>
              <ComponentIdBadge id="TABLE-02" />
              <StatusSignal color="var(--ds-gray-1000)" variant="pill">demo data</StatusSignal>
            </>
          }
          label="Template runtime"
          summary="A dense operations table with filters, sorting, risk signals, and progress."
          title="Runtime operations table"
        />
        <OperationTable />
      </Surface>
    </div>
  );
}

