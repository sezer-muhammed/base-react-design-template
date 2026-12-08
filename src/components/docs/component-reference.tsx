"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CatalogLabel } from "@/components/catalog/catalog-label";
import { ComponentDocPreview } from "@/components/docs/component-doc-preview";
import { Badge } from "@/components/ui/badge";
import { StatusSignal } from "@/components/ui/status-signal";
import { Surface } from "@/components/ui/surface";
import { componentDocs, type ComponentDoc } from "@/data/component-docs";
import { navigateEvent, type NavigateDetail } from "@/lib/in-page-navigation";

const sourceBase = "https://github.com/sezer-muhammed/base-react-design-template/blob/main/";
const docPrefix = "doc-";

/**
 * Every documented primitive as one row that opens in place: live preview, guidance, main props and the
 * source path. Each row is an anchor (#doc-button, #doc-record-table…) that the old /components/<slug> routes
 * redirect to; landing on one opens it. A preview is rendered only while its row is open.
 */
export function ComponentReference() {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());

  const openSlug = useCallback((slug: string) => {
    setOpen((current) => (current.has(slug) ? current : new Set(current).add(slug)));
  }, []);

  useEffect(() => {
    const openFromId = (id: string) => {
      if (id.startsWith(docPrefix)) openSlug(id.slice(docPrefix.length));
    };
    const onHash = () => openFromId(decodeURIComponent(window.location.hash.slice(1)));
    const onNavigate = (event: Event) => openFromId((event as CustomEvent<NavigateDetail>).detail.id);
    onHash();
    window.addEventListener("hashchange", onHash);
    window.addEventListener(navigateEvent, onNavigate);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener(navigateEvent, onNavigate);
    };
  }, [openSlug]);

  const groups = componentDocs.reduce<Record<string, ComponentDoc[]>>((result, component) => {
    (result[component.category] ??= []).push(component);
    return result;
  }, {});

  return (
    <div className="grid gap-6">
      {Object.entries(groups).map(([category, items]) => (
        <section aria-label={category} key={category}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="frost-ground frost-hug text-[18px] font-semibold">{category}</h3>
            <Badge tone="gray">{items.length} components</Badge>
          </div>
          <Surface className="divide-y divide-[var(--ds-gray-alpha-300)] overflow-hidden" tone="flat">
            {items.map((component) => (
              <ReferenceRow
                component={component}
                key={component.slug}
                onToggle={(next) =>
                  setOpen((current) => {
                    const copy = new Set(current);
                    if (next) copy.add(component.slug);
                    else copy.delete(component.slug);
                    return copy;
                  })
                }
                open={open.has(component.slug)}
              />
            ))}
          </Surface>
        </section>
      ))}
    </div>
  );
}

function ReferenceRow({ component, onToggle, open }: { component: ComponentDoc; onToggle: (open: boolean) => void; open: boolean }) {
  return (
    <details
      className="group"
      data-component-id={`DOC-${component.slug.toUpperCase()}`}
      id={`${docPrefix}${component.slug}`}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        if (next !== open) onToggle(next);
      }}
      open={open}
    >
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition hover:bg-[var(--ds-gray-100)] focus-visible:shadow-[var(--ds-focus-ring)] focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <StatusSignal color={component.color} variant="dot" />
            <span className="text-[14px] font-semibold">{component.name}</span>
          </span>
          <span className="mt-0.5 block text-[13px] leading-5 text-[var(--ds-gray-900)]">{component.description}</span>
        </span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 text-[var(--ds-gray-700)] transition group-open:rotate-180" />
      </summary>
      {open ? (
        <div className="grid gap-4 border-t border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-200)] p-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]">
          <div className="min-w-0 rounded-[8px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] p-4">
            <ComponentDocPreview kind={component.preview} />
          </div>
          <div className="grid content-start gap-4 text-[13px] leading-5 text-[var(--ds-gray-900)]">
            <div>
              <CatalogLabel>When to use</CatalogLabel>
              <p className="mt-1">{component.whenToUse}</p>
            </div>
            <div>
              <CatalogLabel>Usage note</CatalogLabel>
              <p className="mt-1">{component.usage}</p>
            </div>
            <div>
              <CatalogLabel>Primary props</CatalogLabel>
              <div className="mt-1 grid gap-1.5">
                {component.api.map((item) => (
                  <code className="rounded-[6px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] px-2.5 py-1.5 text-[12px]" key={item}>
                    {item}
                  </code>
                ))}
              </div>
            </div>
            <a
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ds-gray-1000)] underline decoration-[var(--ds-gray-alpha-500)] underline-offset-4"
              href={`${sourceBase}${component.source}`}
              rel="noreferrer"
              target="_blank"
            >
              {component.source} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      ) : null}
    </details>
  );
}
