import Image from "next/image";
import { ArrowDown } from "lucide-react";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/site-shell";
import { LazySection } from "@/components/showroom/lazy-showcases";
import { OpenPaletteButton } from "@/components/showroom/open-palette-button";
import { platformCapabilities } from "@/config/capabilities";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { GlassTag } from "@/components/ui/glass-tag";
import { RecursiveMenu } from "@/components/ui/recursive-menu";
import { StatusSignal } from "@/components/ui/status-signal";
import { Surface } from "@/components/ui/surface";
import { cn } from "@/lib/cn";
import { siteConfig } from "@/config/site";
import { catalogLayoutProfiles } from "@/config/catalog-layout";
import {
  menuShowcase,
  tokenRows,
  cardSamples,
  assetDemo,
} from "@/data/showroom";
import { capabilityAreas } from "@/data/operations";
import { componentDocs } from "@/data/component-docs";
import { showroomCommandItems } from "@/data/showroom-command-items";
import { showroomGroups, type ShowroomGroup, type ShowroomSection } from "@/data/showroom-sections";
import { CatalogLabel, CatalogSectionHeader } from "@/components/catalog/catalog-label";

/**
 * The whole showroom on one long page: a short intro, then every group of sections in the order of
 * src/data/showroom-sections.ts. Light sections render on the server; heavy ones (charts, tables, motion, the
 * living background, the examples) arrive as their own chunks when they come near the viewport.
 *
 * A product built from this template deletes this file, components/showroom, components/docs,
 * components/catalog, data/showroom*.ts and config/legacy-routes.ts, and gives src/app/page.tsx its own home.
 */
export function ShowroomPage() {
  return (
    <SiteShell commandItems={showroomCommandItems} navigation={showroomNavigation}>
      <div className="catalog-page flex w-full flex-col gap-4 py-3">
        <div className="min-w-0 space-y-16">
          <IntroPanel />
          {showroomGroups.map((group) => (
            <ShowroomGroupBlock group={group} key={group.id}>
              {group.sections.map((section) => (
                <ShowcaseSection key={section.id} section={section}>
                  {sectionContent(section.id)}
                </ShowcaseSection>
              ))}
            </ShowroomGroupBlock>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}

const showroomNavigation = showroomGroups.map((group) => ({
  id: group.id,
  label: group.label,
  number: group.number,
  sections: group.sections.map((section) => ({ id: section.id, label: section.label })),
}));

/** Sections that render on the server; everything else is a LazySection. */
function sectionContent(id: string): ReactNode {
  switch (id) {
    case "tokens":
      return <FoundationTokenTable />;
    case "media":
      return (
        <div className="catalog-adaptive-grid">
          <ImageFrame
            caption="Full visual surface / light glass / edge-safe metadata"
            componentId="MEDIA-01"
            mode="soft"
            title="Calm visual inside the border"
          />
          <ImageFrame
            caption="Full visual surface / soft overlay / metadata flags"
            componentId="MEDIA-02"
            mode="editorial"
            title="A wider visual area with room to breathe"
          />
        </div>
      );
    case "menus":
      return <MenusShowcase />;
    case "card-system":
      return <CardSystem />;
    case "blueprint":
      return <SystemBlueprint />;
    case "start":
      return <StartProduct />;
    default:
      return <LazySection id={id} />;
  }
}

function MenusShowcase() {
  return (
      <div className="grid gap-3 xl:grid-cols-[420px_1fr]">
        <Surface className="overflow-hidden" tone="flat">
          <CatalogSectionHeader
            label="Recursive"
            summary="A tree menu example with unlimited depth."
            title="Navigation tree"
          />
          <RecursiveMenu items={menuShowcase} />
        </Surface>

        <Surface className="overflow-hidden" tone="flat">
          <CatalogSectionHeader
            action={
              <DotLabel color="var(--ds-teal-700)">
                {capabilityAreas.length} items
              </DotLabel>
            }
            label="Dense List"
            summary="A thin border rhythm instead of card clutter for long lists."
            title="Capability areas"
          />
          <div className="grid md:grid-cols-2">
            {capabilityAreas.slice(0, 10).map((area, index) => {
              const color = listAccentColors[index % listAccentColors.length];

              return (
                <div
                  className="group grid min-h-14 grid-cols-[64px_minmax(0,1fr)] items-center gap-3 border-b border-r border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] px-3 py-2 transition hover:bg-[var(--ds-gray-100)]"
                  key={area}
                >
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[var(--ds-gray-700)]">
                    <StatusDot color={color} />
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 text-[13px] font-medium text-[var(--ds-gray-1000)]">
                    {area}
                  </span>
                </div>
              );
            })}
          </div>
        </Surface>
      </div>
  );
}

function CardSystem() {
  return (
    <div className="space-y-3">
      <div className="stagger catalog-adaptive-grid">
        {cardSamples.map((card) => (
          <Card depth="lifted" key={card.title} tone="default">
            <CardHeader>
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase text-[var(--ds-gray-700)]">
                <StatusDot color={card.dot} />
                {card.eyebrow}
              </p>
              <CardTitle className="mt-3">{card.title}</CardTitle>
            </CardHeader>
            <CardDescription>{card.body}</CardDescription>
          </Card>
        ))}
      </div>

      <AssetSpecCard />

      <AssetWideDataCard />
    </div>
  );
}

const architectureLayers = [
  { path: "src/app", purpose: "Routes, metadata, loading, and error boundaries", color: "var(--ds-gray-1000)" },
  { path: "src/components/ui", purpose: "Reusable primitives: keep them", color: "var(--ds-blue-700)" },
  { path: "src/components/layout", purpose: "Site shell, section nav, command palette, footer", color: "var(--ds-blue-700)" },
  { path: "src/features", purpose: "Product modules owned by a domain", color: "var(--ds-green-700)" },
  { path: "src/config", purpose: "Brand, appearance, feature flags and safe defaults", color: "var(--ds-amber-700)" },
  { path: "src/server/contracts", purpose: "Vendor-neutral platform and runtime interfaces", color: "var(--ds-teal-700)" },
  { path: "src/server/adapters", purpose: "Provider implementations that stay behind contracts", color: "var(--ds-red-700)" },
] as const;

const removalSteps = [
  ["Give / its own page", "Replace src/app/page.tsx with the product's home; render it inside SiteShell (or your own shell)."],
  ["Delete the showroom", "src/components/showroom, docs, catalog and examples; src/data/showroom*.ts and component-*.ts; src/config/catalog-layout.ts."],
  ["Drop the old-route redirects", "Delete src/config/legacy-routes.ts and its line in next.config.ts. Keep the host redirects you still need."],
  ["Keep the language", "components/ui, components/layout, globals.css tokens, the theme script and the living background stay as they are."],
] as const;

function StartProduct() {
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(340px,460px)]">
      <Surface className="overflow-hidden" tone="flat">
        <CatalogSectionHeader label="Architecture" summary="UI composition, product features and provider code stay apart, so a product grows without rewriting its base." title="Where things belong" />
        <div className="divide-y divide-[var(--ds-gray-alpha-300)]">
          {architectureLayers.map((layer) => (
            <div className="grid gap-1 px-4 py-3 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center" key={layer.path}>
              <span className="flex items-center gap-2 text-[13px] font-medium">
                <StatusDot color={layer.color} />
                <code className="text-[12px]">{layer.path}</code>
              </span>
              <span className="text-[13px] leading-5 text-[var(--ds-gray-900)]">{layer.purpose}</span>
            </div>
          ))}
        </div>
      </Surface>
      <Surface className="overflow-hidden" tone="flat">
        <CatalogSectionHeader label="Remove the showroom" summary="This page is the template's catalog, not part of a product." title="Four steps" />
        <ol className="grid gap-3 p-4">
          {removalSteps.map(([title, body], index) => (
            <li className="grid grid-cols-[28px_minmax(0,1fr)] gap-2" key={title}>
              <span className="grid h-6 w-6 place-items-center rounded-full border border-[var(--ds-gray-alpha-400)] text-[12px] font-semibold tabular-nums">{index + 1}</span>
              <span>
                <span className="block text-[14px] font-semibold">{title}</span>
                <span className="mt-0.5 block text-[13px] leading-5 text-[var(--ds-gray-900)]">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Surface>
    </div>
  );
}
function formatUsd(amount: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(amount);
}

function ComponentIdBadge({ id }: { id: string }) {
  return (
    <span
      className="inline-flex h-6 items-center rounded-[5px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-200)] px-2 font-mono text-[11px] font-medium uppercase text-[var(--ds-gray-800)]"
      data-component-id={id}
    >
      {id}
    </span>
  );
}

function StatusDot({ className, color }: { className?: string; color: string }) {
  return <StatusSignal className={className} color={color} variant="dot" />;
}

const listAccentColors = [
  "var(--ds-blue-700)",
  "var(--ds-green-700)",
  "var(--ds-amber-700)",
  "var(--ds-red-700)",
  "var(--ds-teal-700)",
  "var(--ds-gray-1000)",
] as const;

const assetChannelColors = [
  "var(--ds-blue-700)",
  "var(--ds-teal-700)",
  "var(--ds-amber-700)",
  "var(--ds-green-700)",
] as const;

function DotLabel({
  children,
  color,
}: {
  children: React.ReactNode;
  color: string;
}) {
  return (
    <StatusSignal color={color} variant="pill">
      {children}
    </StatusSignal>
  );
}


function FoundationTokenTable() {
  return (
    <Surface
      className="overflow-hidden"
      data-component-id="FOUND-01"
      id="found-01-token-table"
      tone="flat"
    >
      <CatalogSectionHeader
        action={
          <>
            <ComponentIdBadge id="FOUND-01" />
            <Badge tone="gray">{tokenRows.length} families</Badge>
          </>
        }
        label="Color tokens"
        summary="The table language matches the data surfaces below: header, row rhythm, hover, and swatch area."
        title="Foundation color table"
      />
      <div className="grid border-b border-[var(--ds-gray-alpha-400)] bg-[var(--ds-gray-100)] px-3 py-2 font-mono text-[11px] uppercase text-[var(--ds-gray-700)] md:grid-cols-[160px_minmax(0,1fr)_300px]">
        <span>Family</span>
        <span className="hidden md:block">Scale</span>
        <span className="hidden md:block pl-1">Use</span>
      </div>
      <div className="divide-y divide-[var(--ds-gray-alpha-300)]">
        {tokenRows.map((row) => (
          <div
            className="grid items-center gap-3 px-3 py-3 text-[13px] transition hover:bg-[var(--ds-gray-100)] md:grid-cols-[160px_minmax(0,1fr)_300px]"
            key={row.family}
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full border border-[var(--ds-gray-alpha-400)]"
                style={{ background: row.swatches[row.swatches.length - 1][1] }}
              />
              <span className="font-medium">{row.family}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {row.swatches.map(([label, value]) => (
                <div
                  className="flex min-w-0 items-center gap-2 rounded-[7px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] px-2 py-1.5 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.72)]"
                  key={`${row.family}-${label}`}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-[5px] border border-[var(--ds-gray-alpha-400)]"
                    style={{ background: value }}
                  />
                  <span className="min-w-0">
                    <span className="block text-[12px] font-medium leading-4">
                      {label}
                    </span>
                    {/* The token name, whole: it wraps rather than being cut to "var(--ds-backgro…". */}
                    <code className="block font-mono text-[10px] leading-4 text-[var(--ds-gray-700)] [overflow-wrap:anywhere]">
                      {value.replace(/^var\((.*)\)$/, "$1")}
                    </code>
                  </span>
                </div>
              ))}
            </div>
            <p className="flex min-h-11 items-center pl-1 text-[13px] leading-5 text-[var(--ds-gray-900)]">
              {row.role}
            </p>
          </div>
        ))}
      </div>
    </Surface>
  );
}

function AssetSpecCard() {
  const channels = assetDemo.channels;

  return (
    <Card
      data-component-id="CARD-01"
      depth="lifted"
      id="card-01-asset-data"
      tone="default"
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div>
          <CardHeader
            className="flex-col items-start"
            action={
              <div className="flex w-full flex-wrap justify-start gap-1.5">
                <ComponentIdBadge id="CARD-01" />
                <DotLabel color="var(--ds-gray-1000)">
                  {assetDemo.identity.market}
                </DotLabel>
                <DotLabel color="var(--ds-blue-700)">
                  {assetDemo.identity.version}
                </DotLabel>
                <DotLabel color="var(--ds-amber-700)">
                  {assetDemo.identity.category}
                </DotLabel>
              </div>
            }
          >
            <p className="font-mono text-[11px] uppercase text-[var(--ds-gray-700)]">
              Flag-heavy data card
            </p>
            <CardTitle className="mt-3 text-[26px] leading-8">
              {assetDemo.identity.name} · {assetDemo.identity.label}
            </CardTitle>
            <CardDescription>
              A domain-neutral record card with flag space, a mini table, and a
              note area for operational metrics, channels, and runtime context.
            </CardDescription>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <DotLabel color="var(--ds-teal-700)">
                {assetDemo.identity.label}
              </DotLabel>
              <DotLabel color="var(--ds-green-700)">healthy</DotLabel>
              <span className="font-mono text-[11px] uppercase text-[var(--ds-gray-700)]">
                Updated 2026.05
              </span>
            </div>
          </CardHeader>

          <div className="grid gap-2 sm:grid-cols-3">
            <SpecPill label="Reliability" value={assetDemo.metrics.reliability} />
            <SpecPill label="Latency" value={`${assetDemo.metrics.latencyMs} ms`} />
            <SpecPill label="Events" value={`${assetDemo.metrics.throughput}k`} />
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              ["Mode", assetDemo.metrics.transport],
              ["Push", "webhook intake ready"],
              ["Pull", "scheduled sync slot"],
              ["Transport", "HTTP / TCP / UDP adapters"],
            ].map(([label, value]) => (
              <div
                className="rounded-[7px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-200)] px-3 py-2.5"
                key={label}
              >
                <p className="font-mono text-[11px] uppercase text-[var(--ds-gray-700)]">
                  {label}
                </p>
                <p className="mt-1 text-[13px] font-medium leading-5">{value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[7px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-200)]">
          <div className="border-b border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] px-3 py-3">
            <p className="font-mono text-[11px] uppercase text-[var(--ds-gray-700)]">
              Runtime budget
            </p>
            <p className="mt-2 text-[24px] font-semibold leading-7">
              {formatUsd(assetDemo.notes.budget)}
            </p>
            <p className="mt-1 text-[12px] leading-5 text-[var(--ds-gray-800)]">
              Monthly placeholder for transport, event volume, and automation cost.
            </p>
          </div>
          <div className="divide-y divide-[var(--ds-gray-alpha-300)]">
            {channels.map((channel, index) => (
              <div className="flex h-10 items-center justify-between px-3" key={channel.name}>
                <span className="flex items-center gap-2 text-[13px] font-medium">
                  <StatusDot color={assetChannelColors[index % assetChannelColors.length]} />
                  {channel.name}
                </span>
                <span className="font-mono text-[12px] text-[var(--ds-gray-900)]">
                  {channel.monthlyVolume.toLocaleString("en-US")}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <CardFooter>
        <div className="flex flex-wrap items-center gap-2">
          {assetDemo.stack.map((item) => (
            <Badge key={item} tone="gray">
              {item}
            </Badge>
          ))}
        </div>
        <p className="mt-2 text-[12px] leading-5 text-[var(--ds-gray-700)]">
          {assetDemo.notes.text}
        </p>
      </CardFooter>
    </Card>
  );
}

function AssetWideDataCard() {
  return (
    <Card
      data-component-id="CARD-04"
      depth="base"
      id="card-04-asset-wide-data"
      tone="default"
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_420px]">
        <div>
          <div className="flex flex-wrap gap-2">
            <ComponentIdBadge id="CARD-04" />
            <Badge tone="gray">wide data</Badge>
            <Badge tone="green">runtime ready</Badge>
          </div>
          <h3 className="mt-4 text-[24px] font-semibold leading-7">
            Wide runtime decision card
          </h3>
          <p className="mt-2 max-w-2xl text-[14px] leading-6 text-[var(--ds-gray-900)]">
            When no image is needed, the horizontal card feels more operational.
            It can summarize channels, adapter readiness, and rollout state in one row family.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
          {assetDemo.channels.map((channel) => (
            <div
              className="flex items-center justify-between rounded-[7px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-200)] px-3 py-2.5"
              key={channel.name}
            >
              <span className="text-[13px] font-semibold">{channel.name}</span>
              <span className="font-mono text-[12px] text-[var(--ds-gray-900)]">
                {channel.monthlyVolume.toLocaleString("en-US")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function SpecPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[7px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] p-3">
      <p className="font-mono text-[11px] uppercase text-[var(--ds-gray-700)]">{label}</p>
      <p className="mt-1 text-[15px] font-semibold">{value}</p>
    </div>
  );
}

function ImageFrame({
  caption,
  componentId,
  mode,
  title,
}: {
  caption: string;
  componentId: string;
  mode: "soft" | "editorial";
  title: string;
}) {
  const soft = mode === "soft";
  const frameTitle = soft ? "Soft metadata surface" : title;
  // Over a dark image the glass needs real white presence to read as frosted glass
  // (not a transparent tint) — bg-white/55 + the glass-frost blur/refraction/halo.
  const transparentTagClass =
    "bg-white/55 border-white/45 text-[var(--ds-gray-1000)] shadow-[0_10px_24px_-18px_rgb(0_0_0_/_0.72)]";

  return (
    <Surface
      className="mx-auto w-full max-w-[920px] overflow-hidden self-start"
      data-component-id={componentId}
      id={componentId.toLowerCase()}
      tone="raised"
    >
      <div className={cn("catalog-ratio-guard relative min-h-[420px] bg-[var(--ds-gray-1000)]", soft ? "max-h-[520px]" : "max-h-[540px]")}>
        <Image
          alt="Motion asset scene used for visual frame testing"
          className={cn(
            "object-cover",
            soft ? "object-[54%_50%] opacity-95" : "opacity-90",
          )}
          fill
          priority={false}
          sizes="(min-width: 1280px) 650px, 100vw"
          src={assetDemo.media.image}
        />
        {soft ? (
          <>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_58%_42%,transparent_34%,rgb(0_0_0_/_0.16)_68%,rgb(0_0_0_/_0.5)_100%)]" />
            <div className="absolute inset-0 bg-gradient-to-br from-black/36 via-transparent to-black/58" />
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/44 to-transparent" />
          </>
        ) : (
          <>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,transparent_38%,rgb(0_0_0_/_0.18)_68%,rgb(0_0_0_/_0.56)_100%)]" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/58 via-transparent to-black/10" />
          </>
        )}
        {/* One row that wraps, so the two tag groups never overlap on a narrow frame. */}
        <div className="absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <ComponentIdBadge id={componentId} />
            <GlassTag className={transparentTagClass} tone="dark">{soft ? "soft glass" : "2026-05-24"}</GlassTag>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <GlassTag className={transparentTagClass} tone="dark">{assetDemo.identity.name}</GlassTag>
            <GlassTag className={transparentTagClass} tone="dark">{soft ? assetDemo.identity.version : assetDemo.media.color}</GlassTag>
          </div>
        </div>
        <div className="absolute inset-x-4 bottom-4">
          <div className="liquid-glass-strong grid gap-3 rounded-[10px] p-4 text-[var(--ds-gray-1000)] sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                <GlassTag className={transparentTagClass} tone="dark">{soft ? "crop-safe" : "full bleed"}</GlassTag>
                <GlassTag className={transparentTagClass} tone="dark">{soft ? "edge meta" : "vignette"}</GlassTag>
              </div>
              <h3 className="text-[22px] font-semibold leading-7 text-[var(--ds-gray-1000)]">{frameTitle}</h3>
              <p className="mt-2 max-w-md text-[13px] leading-5 text-[var(--ds-gray-900)]">{caption}</p>
            </div>
            <div className="flex flex-wrap gap-2 sm:max-w-[280px] sm:justify-end">
              <GlassTag className={transparentTagClass} tone="dark">mode: {assetDemo.media.trim}</GlassTag>
              <GlassTag className={transparentTagClass} tone="dark">scope: {assetDemo.identity.market}</GlassTag>
              <GlassTag className={transparentTagClass} tone="dark">latency: {assetDemo.metrics.latencyMs}ms</GlassTag>
            </div>
          </div>
        </div>
      </div>
    </Surface>
  );
}

function SystemBlueprint() {
  return (
    <Surface
      className="overflow-hidden"
      data-component-id="BLUE-01"
      id="blue-01-runtime-capabilities"
      tone="flat"
    >
      <CatalogSectionHeader
        action={<ComponentIdBadge id="BLUE-01" />}
        label="Architecture slots"
        summary="These are intentionally contract-level placeholders: enough structure to extend later without hard-coding infrastructure today."
        title="Runtime capability map"
      />
      <div className="stagger grid gap-3 p-3 md:grid-cols-2 xl:grid-cols-3">
        {platformCapabilities.map((capability) => (
          <Card
            data-component-id={capability.id}
            depth="base"
            id={capability.id.toLowerCase()}
            key={capability.id}
            tone="default"
          >
            <CardHeader
              action={<ComponentIdBadge id={capability.id} />}
              className="mb-3"
            >
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase text-[var(--ds-gray-700)]">
                <StatusDot color={capability.color} />
                {capability.mode}
              </p>
              <CardTitle className="mt-2">{capability.title}</CardTitle>
            </CardHeader>
            <div className="grid gap-2">
              {capability.items.map((item) => (
                <div
                  className="flex min-h-9 items-center gap-2 rounded-[7px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-200)] px-2.5 text-[13px]"
                  key={item}
                >
                  <StatusDot color={capability.color} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </Surface>
  );
}

function IntroPanel() {
  const sectionCount = showroomGroups.reduce((total, group) => total + group.sections.length, 0);

  return (
    <section aria-labelledby="intro-title" className="grid gap-6 pt-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,440px)] xl:items-end" id="top">
      <div>
        <CatalogLabel size="lg">Design system · one page</CatalogLabel>
        <h1 className="frost-ground frost-hug mt-2 max-w-3xl text-[38px] font-semibold leading-[1.05] sm:text-[52px]" id="intro-title">
          Every piece of the system, on one page.
        </h1>
        <p className="frost-ground frost-hug mt-4 max-w-2xl text-[15px] leading-7 text-[var(--ds-gray-900)]">
          {siteConfig.name} is a Next.js and Tailwind starter with its design system built in. Read it from the
          tokens down to whole screens, jump with the section list, or press Ctrl K to find any component.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <ButtonLink href="#foundation" icon={ArrowDown} variant="primary">
            Start at the foundation
          </ButtonLink>
          <OpenPaletteButton>Find a component</OpenPaletteButton>
        </div>
      </div>
      <Surface className="overflow-hidden" tone="frost">
        <div className="grid grid-cols-3 divide-x divide-[var(--ds-gray-alpha-300)]">
          {[
            ["Groups", String(showroomGroups.length)],
            ["Sections", String(sectionCount)],
            ["Documented", String(componentDocs.length)],
          ].map(([label, value]) => (
            <div className="p-4" key={label}>
              <CatalogLabel>{label}</CatalogLabel>
              <p className="mt-2 text-[22px] font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <nav aria-label="Contents" className="border-t border-[var(--ds-gray-alpha-400)] p-2">
          <ol className="grid grid-cols-2 gap-x-2 sm:grid-cols-3 xl:grid-cols-2">
            {showroomGroups.map((group) => (
              <li key={group.id}>
                <a
                  className="flex min-h-9 items-center gap-2 rounded-[6px] px-2 text-[13px] font-medium text-[var(--ds-gray-1000)] transition hover:bg-[var(--ds-gray-100)] focus-visible:shadow-[var(--ds-focus-ring)] focus-visible:outline-none"
                  href={`#${group.id}`}
                >
                  <span className="w-5 shrink-0 text-[12px] tabular-nums text-[var(--ds-gray-700)]">{group.number}</span>
                  <span className="truncate">{group.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </Surface>
    </section>
  );
}

function ShowroomGroupBlock({ children, group }: { children: ReactNode; group: ShowroomGroup }) {
  return (
    <section aria-labelledby={`${group.id}-title`} className="showroom-group space-y-10" data-showroom-group={group.id} id={group.id}>
      <header className="grid gap-3 border-t border-[var(--ds-gray-alpha-400)] pt-8 xl:grid-cols-[minmax(0,1fr)_minmax(320px,560px)] xl:items-end">
        <div>
          <CatalogLabel size="lg">{group.number} / {group.label}</CatalogLabel>
          <h2 className="frost-ground frost-hug mt-2 text-[32px] font-semibold leading-[1.1] sm:text-[38px]" id={`${group.id}-title`}>
            {group.title}
          </h2>
        </div>
        <p className="frost-ground frost-hug max-w-xl text-[14px] leading-6 text-[var(--ds-gray-900)]">{group.summary}</p>
      </header>
      {children}
    </section>
  );
}

function ShowcaseSection({ children, section }: { children: ReactNode; section: ShowroomSection }) {
  const layoutProfile = catalogLayoutProfiles[section.layout];

  return (
    <section
      aria-labelledby={`${section.id}-title`}
      className="catalog-section"
      data-component-id={section.componentId}
      data-showroom-section={section.id}
      id={section.id}
    >
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <CatalogLabel className="flex flex-wrap items-center gap-2">
            <ComponentIdBadge id={section.componentId} />
            <span>{section.label}</span>
          </CatalogLabel>
          <h3 className="frost-ground frost-hug mt-1 text-[24px] font-semibold leading-7" id={`${section.id}-title`}>
            {section.title}
          </h3>
        </div>
        <p className="frost-ground frost-hug max-w-xl text-[13px] leading-5 text-[var(--ds-gray-900)]">{section.summary}</p>
      </div>
      <div className={layoutProfile.bodyClassName}>{children}</div>
    </section>
  );
}
