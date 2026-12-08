"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar, type CalendarEvent, type DateRange } from "@/components/ui/calendar";
import { AvatarGroup } from "@/components/ui/avatar-group";
import { CompanyLogo } from "@/components/ui/company-logo";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { ProgressCell } from "@/components/ui/progress-cell";
import { SearchInput, type SearchItem } from "@/components/ui/search-input";
import { StatusSignal } from "@/components/ui/status-signal";
import { Surface } from "@/components/ui/surface";
import { PreferenceRow, Segmented, Toggle } from "@/components/ui/toggle";
import { ProgressDemo, SegmentedDemo, SpinnerDemo, ToggleDemo } from "./liquid-demos";
import { text } from "@/components/ui/typography";
import { CATEGORICAL_PALETTE } from "@/lib/chart-theme";
import { getScoreColor, getScoreGrade } from "@/lib/score-colors";
import { CatalogSectionHeader } from "@/components/catalog/catalog-label";

const typeScale: { key: keyof typeof text; sample: string }[] = [
  { key: "display", sample: "Display" },
  { key: "pageTitle", sample: "Page title" },
  { key: "bandTitle", sample: "Band title" },
  { key: "sectionTitle", sample: "Section title" },
  { key: "lead", sample: "Lead paragraph copy for intros." },
  { key: "body", sample: "Body copy for dense reading surfaces." },
  { key: "small", sample: "Small supporting copy." },
  { key: "caption", sample: "Caption / helper text." },
  { key: "meta", sample: "Meta / 12 Dec, 14:02" },
];

const scoreSamples = [42, 63, 81, 95];

const runStates = [
  { color: "var(--ds-green-700)", state: "Healthy" },
  { color: "var(--ds-blue-700)", state: "Running" },
  { color: "var(--ds-amber-700)", state: "Watch" },
  { color: "var(--ds-gray-700)", state: "Queued" },
] as const;

/** 48 sample training runs: eight model families, six kinds of run each. */
const runs: SearchItem[] = ["resnet-50", "resnet-101", "vit-b16", "vit-l14", "llama-ft", "clip-distill", "whisper-small", "yolo-v8"].flatMap((family, f) =>
  ["baseline", "sweep", "lr 3e-4", "fp16", "eval", "ablation"].map((kind, k) => {
    const state = runStates[(f + k) % runStates.length];
    return { color: state.color, description: state.state, id: `${family}-${k}`, label: `${family} ${kind}` };
  }),
);

const agendaItems: CalendarEvent[] = [
  { color: "var(--ds-sky-700)", time: "09:30", title: "Stand-up" },
  { color: "var(--ds-purple-700)", time: "11:00", title: "Model review" },
  { color: "var(--ds-teal-700)", time: "14:30", title: "Deploy window" },
  { color: "var(--ds-amber-700)", time: "16:00", title: "1:1 with Ada" },
];

/** A made-up week: two things on most weekdays, nothing at weekends. */
function sampleAgenda(date: Date) {
  if (date.getDay() === 0 || date.getDay() === 6) return [];
  return agendaItems.filter((_, k) => (date.getDate() + k) % 3 !== 0).slice(0, 2);
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Type scale, score signals and the chart palette: the "Type" part of the showroom. */
export function TypeShowcase() {
  return (
    <div className="grid gap-3">
      <Surface
        className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
        id="prim-typography"
        tone="flat"
      >
        <CatalogSectionHeader
          label="Typography"
          summary="The central type scale exported from components/ui/typography.ts as class strings."
          title="Type scale"
        />
        <div className="divide-y divide-[var(--ds-gray-alpha-300)]">
          {typeScale.map((row) => (
            <div
              className="grid items-baseline gap-2 px-4 py-3 sm:grid-cols-[120px_1fr]"
              key={row.key}
            >
              <code className="font-mono text-[11px] text-[var(--ds-gray-700)]">
                {row.key}
              </code>
              <span className={text[row.key]}>{row.sample}</span>
            </div>
          ))}
        </div>
      </Surface>

      <div className="grid gap-3 xl:grid-cols-[1fr_360px]">
        <Surface
          className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
          id="prim-scores"
          tone="flat"
        >
          <CatalogSectionHeader
            label="score-colors · ProgressCell"
            summary="Color rides on the signal dot (RED→AMBER→GREEN); the grade, bar, and number stay neutral."
            title="Score signals"
          />
          <div className="divide-y divide-[var(--ds-gray-alpha-300)]">
            {scoreSamples.map((score) => (
              <div className="flex items-center gap-3 px-4 py-3" key={score}>
                <StatusSignal color={getScoreColor(score)} variant="dot" />
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[7px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-200)] text-[13px] font-semibold text-[var(--ds-gray-1000)]">
                  {getScoreGrade(score)}
                </span>
                <ProgressCell color="var(--ds-gray-1000)" showValue value={score} />
              </div>
            ))}
          </div>
        </Surface>

        <Surface
          className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
          id="prim-chart"
          tone="flat"
        >
          <CatalogSectionHeader
            label="chart-theme"
            summary="Categorical palette for multi-series charts."
            title="Chart palette"
          />
          <div className="flex flex-wrap gap-2 p-4">
            {CATEGORICAL_PALETTE.map((color, index) => (
              <span
                className="h-8 w-8 rounded-[6px] border border-[var(--ds-gray-alpha-400)]"
                key={color}
                style={{ background: color }}
                title={`categorical(${index})`}
              />
            ))}
          </div>
        </Surface>
      </div>

    </div>
  );
}

/** Controls, search, logo avatars, state placeholders and pagination. */
export function PrimitivesShowcase() {
  const [notify, setNotify] = useState(true);
  const [compact, setCompact] = useState(false);
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [page, setPage] = useState(3);
  const [picked, setPicked] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>(() => {
    const today = new Date();
    return { end: addDays(today, 8), start: addDays(today, 2) };
  });

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 xl:grid-cols-2">
        <Surface
          className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
          id="prim-controls"
          tone="flat"
        >
          <CatalogSectionHeader
            label="Toggle · Segmented · PreferenceRow"
            summary="Switches, settings rows, and a segmented control for small enumerations."
            title="Form controls"
          />
          <div className="p-4">
            <PreferenceRow
              control={<Toggle checked={notify} label="Notifications" onChange={setNotify} />}
              hint="Send an email when a run finishes."
              title="Run notifications"
            />
            <PreferenceRow
              control={<Toggle checked={compact} label="Compact density" onChange={setCompact} />}
              hint="Tighten row heights across tables."
              title="Compact density"
            />
            <PreferenceRow
              control={
                <Segmented
                  label="Theme"
                  onChange={setTheme}
                  options={[
                    { label: "System", value: "system" },
                    { label: "Light", value: "light" },
                    { label: "Dark", value: "dark" },
                  ]}
                  value={theme}
                />
              }
              hint="Override the OS color scheme."
              title="Theme"
            />
          </div>
        </Surface>

        <Surface
          className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
          id="prim-search"
          tone="flat"
        >
          <CatalogSectionHeader
            label="SearchInput"
            summary="A bold field that lists live results as you type and says how many match; below it, the quiet frosted field."
            title="Search"
          />
          <div className="grid gap-6 p-4">
            <SearchInput
              defaultValue="vit"
              items={runs}
              label="Search runs"
              noun="runs"
              onSelect={(item) => setPicked(item.label)}
              placeholder="Search runs"
            />
            <p aria-live="polite" className="-mt-4 min-h-5 text-[12px] text-[var(--ds-gray-900)]">
              {picked ? `Opened ${picked}` : "Arrow keys move through the results; Enter opens one."}
            </p>
            <SearchInput label="Search records" placeholder="Search records" shortcut="/" variant="frosted" />
          </div>
        </Surface>
      </div>

      <Surface className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]" id="prim-liquid" tone="flat">
        <CatalogSectionHeader
          label="Toggle · Segmented · ProgressCell · Spinner"
          summary="Liquid controls on springs: the default of each first, then its variants. Colour arrives only as light."
          title="Liquid controls"
        />
        <div className="grid gap-3 p-4">
          <ToggleDemo />
          <SegmentedDemo />
          <ProgressDemo />
          <SpinnerDemo />
        </div>
      </Surface>

      <Surface
        className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
        id="prim-logo"
        tone="flat"
      >
        <CatalogSectionHeader
          label="CompanyLogo"
          summary="One avatar is a frosted square with the initials and a small dot of light; a group overlaps and opens up under the pointer."
          title="Avatars"
        />
        <div className="grid gap-4 p-4 md:grid-cols-2">
          <ul className="m-0 grid list-none gap-0 rounded-[14px] border border-[var(--ds-gray-alpha-300)] p-1.5">
            {[
              ["Acme", "12 open roles"],
              ["Globex", "4 open roles"],
              ["Initech", "7 open roles"],
              ["Bora Sezer", "You, admin"],
            ].map(([name, meta]) => (
              <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-2 py-1.5 text-[13.5px]" key={name}>
                <CompanyLogo name={name} size={30} />
                <span className="truncate font-medium">{name}</span>
                <span className="whitespace-nowrap text-[12px] text-[var(--ds-gray-900)]">{meta}</span>
              </li>
            ))}
          </ul>
          <div className="grid content-start gap-3 rounded-[14px] border border-[var(--ds-gray-alpha-300)] px-4 py-3.5">
            <p className="m-0 text-[14px] font-semibold">Following this role</p>
            <AvatarGroup caption="5 following. Point at one to see the name." label="Companies and people following" names={["Acme", "Globex", "Initech", "Hooli", "Bora Sezer"]} />
          </div>
        </div>
      </Surface>

      <Surface
        className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
        id="prim-states"
        tone="flat"
      >
        <CatalogSectionHeader
          label="EmptyState"
          summary="Empty, error, and loading placeholders for content regions."
          title="State placeholders"
        />
        <div className="grid gap-3 p-4 lg:grid-cols-3">
          <EmptyState
            action={
              <Button size="sm" type="button" variant="secondary">
                Clear filters
              </Button>
            }
            body="Try adjusting your filters to find what you're looking for."
            title="No results"
            variant="empty"
          />
          <EmptyState
            body="We couldn't load this data. Please try again."
            title="Something went wrong"
            variant="error"
          />
          <EmptyState body="Fetching the latest records…" title="Loading" variant="loading" />
        </div>
      </Surface>

      <div className="grid gap-3 xl:grid-cols-2">
        <Surface
          className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
          id="prim-pagination"
          tone="flat"
        >
          <CatalogSectionHeader
            label="Pagination"
            summary="Drag or flick the page slider and it snaps to a page; the numbers slide under the pill like a camera's mode picker. Both follow the same page."
            title="Pagination"
          />
          <div className="grid justify-items-center gap-8 p-4 py-6">
            <Pagination currentPage={page} limit={20} onPageChange={setPage} total={420} />
            <Pagination currentPage={page} limit={20} onPageChange={setPage} total={420} variant="numbers" />
          </div>
        </Surface>

        <Surface
          className="overflow-hidden scroll-mt-[var(--showroom-scroll-mt)]"
          id="prim-calendar"
          tone="flat"
        >
          <CatalogSectionHeader
            label="Calendar"
            summary="Pick two days and a rail of light joins them; or scroll a strip of days and read what is on."
            title="Calendar"
          />
          <div className="flex flex-wrap items-start justify-center gap-x-6 gap-y-8 p-4 py-6">
            <Calendar mode="range" onRangeChange={setRange} range={range} />
            <Calendar agenda={sampleAgenda} variant="week" />
          </div>
        </Surface>
      </div>
    </div>
  );
}
