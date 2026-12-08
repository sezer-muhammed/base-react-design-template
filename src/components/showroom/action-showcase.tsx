"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpRight,
  BookOpen,
  Command,
  Menu,
  Search,
  Sparkles,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { ActionBar } from "@/components/ui/action-bar";
import { Alert, AlertAction, type AlertTone } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GlassTag } from "@/components/ui/glass-tag";
import { DialogFrame } from "@/components/ui/overlay-frame";
import { ProgressCell } from "@/components/ui/progress-cell";
import { RecordTable, type RecordTableColumn } from "@/components/ui/record-table";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { StatusSignal } from "@/components/ui/status-signal";
import { Surface } from "@/components/ui/surface";
import { Toast, ToastProvider } from "@/components/ui/toast";

const alertRows: { action?: string; body: string; duration?: number; id: string; title: string; tone: AlertTone }[] = [
  { body: "Sync resumes at 14:00.", duration: 6500, id: "ALERT-01", title: "Info.", tone: "info" },
  { action: "Undo", body: "Changes are in your draft.", duration: 8000, id: "ALERT-02", title: "Saved.", tone: "success" },
  { action: "Review", body: "Two checks failed on main.", id: "ALERT-03", title: "Risk.", tone: "danger" },
];

const graphRows = [
  {
    color: "var(--ds-blue-700)",
    description: "Baseline product direction signal. Use it when a row needs calm but visible priority context.",
    id: "graph-vision",
    label: "Vision",
    stage: "Baseline",
    value: 72,
  },
  {
    color: "var(--ds-teal-700)",
    description: "Live customer or user-experience signal. Good for records that need empathy and feedback context.",
    id: "graph-empathy",
    label: "Empathy",
    stage: "Live",
    value: 88,
  },
  {
    color: "var(--ds-amber-700)",
    description: "Review-needed signal. It marks attention without turning the whole row into a warning block.",
    id: "graph-risk",
    label: "Risk",
    stage: "Review",
    value: 54,
  },
  {
    color: "var(--ds-red-700)",
    description: "Judgment or confidence signal for decisions that need human review before shipping.",
    id: "graph-trust",
    label: "Trust",
    stage: "Ready",
    value: 67,
  },
] as const;

const graphColumns: RecordTableColumn<(typeof graphRows)[number]>[] = [
  {
    header: "Signal",
    key: "signal",
    render: (row) => (
      <InfoTooltip
        color={row.color}
        description={row.description}
        label={row.label}
      />
    ),
  },
  {
    className: "w-[112px]",
    header: "Stage",
    key: "stage",
    render: (row) => (
      <StatusSignal color={row.color} variant="pill">
        {row.stage}
      </StatusSignal>
    ),
  },
  {
    className: "w-[180px]",
    header: "Value",
    key: "value",
    render: (row) => <ProgressCell color="var(--ds-gray-1000)" showValue value={row.value} />,
  },
];

const badgeRows = [
  ["Retail", "var(--ds-gray-1000)"],
  ["Active", "var(--ds-blue-700)"],
  ["Done", "var(--ds-green-700)"],
  ["Medium Risk", "var(--ds-amber-700)"],
  ["High Risk", "var(--ds-red-700)"],
  ["Judgment", "var(--ds-blue-700)"],
  ["Empathy", "var(--ds-teal-700)"],
] as const;

export function ActionShowcase() {
  return (
    <ToastProvider>
      <div className="grid items-start gap-3 xl:grid-cols-[1fr_360px]">
        <Surface
          className="p-4"
          data-component-id="ACTION-01"
          id="action-01-toolbar"
          tone="flat"
        >
          <div className="mb-3">
            <ComponentIdBadge id="ACTION-01" />
          </div>
          <ActionBar>
            <Button icon={BookOpen} variant="primary">
              Explore flows
            </Button>
            <Button icon={ArrowUpRight} variant="secondary">
              Runtime detail
            </Button>
            <Button icon={Search} variant="ghost">
              Search
            </Button>
            <Button icon={Menu} size="sm" variant="secondary">
              Menu
            </Button>
          </ActionBar>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {badgeRows.map(([label, color]) => (
              <StatusSignal color={color} key={label} variant="pill">
                {label}
              </StatusSignal>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <GlassTag tone="dark">glass tag</GlassTag>
            <GlassTag tone="dark">blur edge</GlassTag>
            <GlassTag tone="dark">soft light</GlassTag>
          </div>
        </Surface>

        <Surface
          className="overflow-hidden self-start"
          data-component-id="ACTION-02"
          id="action-02-compact-toolbar"
          tone="flat"
        >
          <div className="flex items-center justify-between border-b border-[var(--ds-gray-alpha-400)] px-3 py-2">
            <div className="flex items-center gap-2">
              <Command aria-hidden="true" className="h-4 w-4 text-[var(--ds-gray-700)]" />
              <span className="text-[13px] font-medium">Compact toolbar</span>
            </div>
            <div className="flex items-center gap-2">
              <ComponentIdBadge id="ACTION-02" />
              <Badge tone="gray">3 actions</Badge>
            </div>
          </div>
          <div className="grid grid-cols-3 divide-x divide-[var(--ds-gray-alpha-300)]">
            {["Analysis", "Priority", "Path"].map((item, index) => (
              <button
                className="flex h-20 flex-col items-center justify-center gap-2 text-[13px] font-medium hover:bg-[var(--ds-gray-100)]"
                key={item}
                type="button"
              >
                <span className="font-mono text-[11px] text-[var(--ds-gray-700)]">
                  0{index + 1}
                </span>
                {item}
              </button>
            ))}
          </div>
        </Surface>

        <div className="grid gap-3 lg:grid-cols-3 xl:col-span-2">
          {alertRows.map((row) => (
            <AlertDemo key={row.id} {...row} />
          ))}
        </div>

        <Surface
          className="overflow-hidden xl:col-span-2"
          data-component-id="GRAPH-01"
          id="graph-01-signal-bars"
          tone="flat"
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <ComponentIdBadge id="GRAPH-01" />
                <Badge tone="gray">bar alternative</Badge>
              </div>
              <h3 className="mt-4 text-[18px] font-semibold">Signal bars</h3>
              <p className="mt-1 max-w-xl text-[13px] leading-5 text-[var(--ds-gray-900)]">
                The same signal data expressed with the reusable table primitive.
              </p>
              <div className="mt-4 overflow-hidden rounded-[8px] border border-[var(--ds-gray-alpha-300)]">
                <RecordTable
                  columns={graphColumns}
                  getRowId={(row) => row.id}
                  minWidth={440}
                  rows={graphRows}
                />
              </div>
            </div>
            <Card depth="flat" tone="muted">
              <CardHeader action={<Sparkles className="h-4 w-4 text-[var(--ds-gray-700)]" />}>
                <CardTitle>Badge rail</CardTitle>
                <CardDescription>
                  The same badge family, slightly more decorative, while staying aligned with the table language.
                </CardDescription>
              </CardHeader>
              <div className="flex flex-wrap gap-2">
                <StatusSignal color="var(--ds-blue-700)" variant="pill">AI Ready</StatusSignal>
                <StatusSignal color="var(--ds-green-700)" variant="pill">Governed</StatusSignal>
                <StatusSignal color="var(--ds-blue-700)" variant="pill">Judgment</StatusSignal>
                <StatusSignal color="var(--ds-amber-700)" variant="pill">Review</StatusSignal>
                <GlassTag tone="dark">glass</GlassTag>
              </div>
            </Card>
          </div>
        </Surface>

        <Surface
          className="grid gap-3 p-4 xl:col-span-2 lg:grid-cols-3"
          data-component-id="OVER-01"
          id="over-01-modal-toast"
          tone="flat"
        >
          <OverlayDemo caption="The window grows out of the button and folds back into it." title="Modal">
            <DialogExample />
          </OverlayDemo>
          <OverlayDemo caption="The light under the toast runs down; point at it to hold it. Or skip the card and say it beside the button." title="Toast">
            <ToastExample />
          </OverlayDemo>
          <OverlayDemo caption="Hover or focus a dot: it grows into the tip, or a thread of light leads to it." title="Tooltip">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
              <InfoTooltip color="var(--ds-green-700)" description="95 of every 100 requests finished faster than this. Lower is better." label="p95 latency" side="bottom" />
              <InfoTooltip color="var(--ds-sky-700)" description="Requests that waited in the queue before a worker picked them up." label="Queue time" side="bottom" variant="thread" />
            </div>
          </OverlayDemo>
        </Surface>
      </div>
    </ToastProvider>
  );
}

function OverlayDemo({ caption, children, title }: { caption: string; children: ReactNode; title: string }) {
  return (
    <div className="grid content-start gap-3 rounded-[12px] border border-[var(--ds-gray-alpha-400)] p-4">
      <div>
        <h3 className="text-[14px] font-semibold text-[var(--ds-gray-1000)]">{title}</h3>
        <p className="mt-0.5 text-[12.5px] leading-5 text-[var(--ds-gray-900)]">{caption}</p>
      </div>
      {children}
    </div>
  );
}

function AlertDemo({ action, body, duration, id, title, tone }: (typeof alertRows)[number]) {
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(false);
  const timed = Boolean(duration);

  return (
    <div className="grid min-h-[52px] items-center [&>*]:[grid-area:1/1]" data-component-id={id} id={id.toLowerCase()}>
      {gone ? (
        <button
          className="srt-text-action justify-self-center"
          onClick={() => {
            setGone(false);
            setRound((value) => value + 1);
          }}
          type="button"
        >
          Show again
        </button>
      ) : (
        <Alert
          action={action ? <AlertAction>{action}</AlertAction> : undefined}
          duration={duration}
          key={round}
          onDismiss={timed ? () => setGone(true) : undefined}
          title={title}
          tone={tone}
        >
          {body}
        </Alert>
      )}
    </div>
  );
}

function ToastExample() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("saved");

  return (
    <div className="grid gap-3">
      <div>
        <Button data-component-id="OVER-02" onClick={() => setOpen(true)} type="button">
          Save component
        </Button>
      </div>
      <Toast
        action={{ altText: "Undo from the component's history", label: "Undo", onClick: () => setOpen(false) }}
        description="Your changes to Button are live in the catalog."
        onOpenChange={setOpen}
        open={open}
        title="Component saved"
      />
      <div className="grid gap-1.5">
        <label className="text-[12px] text-[var(--ds-gray-900)]" htmlFor="toast-inline-name">
          Component name
        </label>
        <div className="flex gap-2">
          <input
            className="h-9 min-w-0 flex-1 rounded-[10px] border border-[var(--ds-gray-alpha-500)] bg-[var(--ds-background-100)] px-3 text-[13px] outline-none focus-visible:shadow-[var(--ds-focus-ring)]"
            defaultValue="Primary button"
            id="toast-inline-name"
          />
          <Button
            onClick={() => {
              setStatus("saving");
              window.setTimeout(() => setStatus("saved"), 700);
            }}
            type="button"
            variant="primary"
          >
            Save
          </Button>
        </div>
        <Toast
          color={status === "saving" ? "var(--ds-blue-700)" : "var(--ds-green-700)"}
          description={status === "saving" ? undefined : "just now"}
          open={status !== "idle"}
          title={status === "saving" ? "Saving…" : "Saved"}
          variant="inline"
        />
      </div>
    </div>
  );
}

function DialogExample() {
  const [published, setPublished] = useState(false);

  return (
    <div className="grid justify-items-start gap-2">
      <p className="flex items-center gap-2 text-[12.5px] text-[var(--ds-gray-900)]">
        <StatusSignal color={published ? "var(--ds-green-700)" : "var(--ds-amber-700)"} variant="dot" />
        {published ? "Published just now" : "3 unpublished edits"}
      </p>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button data-component-id="OVER-01" type="button" variant="primary">
            Publish changes
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="srt-veil fixed inset-0 z-40" />
          <DialogFrame
            description="Your 3 edits to Button go live for everyone on the team."
            footer={
              <>
                <Dialog.Close asChild>
                  <Button type="button" variant="secondary">
                    Cancel
                  </Button>
                </Dialog.Close>
                <Dialog.Close asChild>
                  <Button onClick={() => setPublished(true)} type="button" variant="primary">
                    Publish
                  </Button>
                </Dialog.Close>
              </>
            }
            title="Publish changes?"
          />
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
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
