"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { CalmField } from "@/components/ui/calm-field";
import { StatusDot } from "@/components/ui/status-signal";
import { FerroVessel } from "@/components/ui/ferro-vessel";
import { Gauge } from "@/components/ui/gauge";
import { ProgressCell } from "@/components/ui/progress-cell";
import { Spinner } from "@/components/ui/spinner";
import { Segmented, Toggle } from "@/components/ui/toggle";
import { ferroStats, resetFerroStats, type FrameStats } from "@/lib/ferro";

/**
 * Showroom demos for the liquid and ferrofluid family: each one shows the default first, then its variants.
 * Plain sans labels; the catalog chrome (ids, mono labels) stays in the sections around them.
 */

function Demo({ children, note, title }: { children: ReactNode; note?: string; title: string }) {
  return (
    <div className="grid min-w-0 content-start gap-3 rounded-[12px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] p-4">
      <div>
        <p className="text-[14px] font-semibold text-[var(--ds-gray-1000)]">{title}</p>
        {note ? <p className="mt-0.5 text-[12px] leading-4 text-[var(--ds-gray-900)]">{note}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** Toggle: liquid knob (default), the state written in the track, a row lit from within. */
export function ToggleDemo() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const [c, setC] = useState(true);
  const [d, setD] = useState(false);
  const [e, setE] = useState(true);
  const [f, setF] = useState(false);
  const row = (label: string, control: ReactNode) => (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--ds-gray-alpha-300)] py-2 text-[13px] font-medium text-[var(--ds-gray-1000)] last:border-b-0">
      <span>{label}</span>
      {control}
    </div>
  );
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Demo note="Default. The knob flows across like a drop." title="Liquid knob">
        <div>
          {row("Auto-deploy", <Toggle checked={a} label="Auto-deploy" onChange={setA} />)}
          {row("Preview comments", <Toggle checked={b} label="Preview comments" onChange={setB} />)}
        </div>
      </Demo>
      <Demo note={'variant="word": On and Off written in the track.'} title="Toggle that writes its state">
        <div>
          {row("Push notifications", <Toggle checked={c} label="Push notifications" onChange={setC} variant="word" />)}
          {row("Sound", <Toggle checked={d} label="Sound" onChange={setD} variant="word" />)}
        </div>
      </Demo>
      <Demo note={'variant="row": the whole row is the switch.'} title="Row lit from within">
        <div className="grid gap-2">
          <Toggle checked={e} hint="Up to 8 nodes at peak" label="GPU autoscale" onChange={setE} variant="row" />
          <Toggle checked={f} hint="Cheaper, may stop early" label="Spot instances" onChange={setF} variant="row" />
        </div>
      </Demo>
    </div>
  );
}

/** Segmented: the liquid thumb. */
export function SegmentedDemo() {
  const [theme, setTheme] = useState("system");
  const [range, setRange] = useState("90d");
  return (
    <Demo note="The thumb's leading edge springs ahead and the rest follows, so it stretches across and gathers in the new option." title="Segmented, liquid thumb">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="grid gap-1.5">
          <span className="text-[12px] text-[var(--ds-gray-900)]">Theme</span>
          <Segmented label="Theme" onChange={setTheme} options={[{ label: "System", value: "system" }, { label: "Light", value: "light" }, { label: "Dark", value: "dark" }]} value={theme} />
        </div>
        <div className="grid gap-1.5">
          <span className="text-[12px] text-[var(--ds-gray-900)]">Chart range</span>
          <Segmented label="Chart range" onChange={setRange} options={[{ label: "30 days", value: "30d" }, { label: "90 days", value: "90d" }, { label: "12 months", value: "12m" }]} value={range} />
        </div>
      </div>
    </Demo>
  );
}

const ITEMS = [
  { name: "report-q3.pdf", color: "var(--ds-blue-700)" },
  { name: "Nightly backup", color: "var(--ds-green-700)", v: 100, word: "Done" },
  { name: "Index rebuild", color: "var(--ds-amber-700)", v: 34, word: "Paused" },
];

/** ProgressCell: liquid fill (default) and ten large dots; the first item keeps uploading. */
export function ProgressDemo() {
  const [v, setV] = useState(72);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let hold = 0;
    const id = window.setInterval(() => {
      setV((cur) => {
        if (cur >= 100) { if (++hold > 2) { hold = 0; return 8; } return cur; }
        return Math.min(100, cur + 7);
      });
    }, 2200);
    return () => window.clearInterval(id);
  }, []);
  const list = (variant: "liquid" | "dots") => (
    <ul className="grid gap-3">
      {ITEMS.map((it, i) => {
        const value = i === 0 ? v : it.v!, done = value >= 100;
        const color = i === 0 && done ? "var(--ds-green-700)" : it.color;
        const word = i === 0 ? (done ? "Done" : "Uploading") : it.word;
        return (
          <li className="grid gap-1.5" key={it.name}>
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="min-w-0 truncate text-[var(--ds-gray-1000)]">
                {it.name} <span className="text-[12px] text-[var(--ds-gray-900)]">{word}</span>
              </span>
              <span className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{value}%</span>
            </div>
            <ProgressCell className="w-full" color={color} label={it.name} value={value} variant={variant} />
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Demo note="Default. The level springs when the value changes and its front ripples, then settles." title="Liquid fill">
        {list("liquid")}
      </Demo>
      <Demo note={'variant="dots": ten dots, each a tenth.'} title="Few, large dots">
        {list("dots")}
      </Demo>
    </div>
  );
}

/** Spinner: three gathering dots (default) and a liquid drop; both settle when the work is done. */
export function SpinnerDemo() {
  const [done, setDone] = useState(false);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Demo note="Default. Replaces a spinning icon; merges into one dot when it finishes." title="Three gathering dots">
        <div className="flex items-center gap-3 text-[13px] text-[var(--ds-gray-1000)]">
          <Spinner done={done} />
          <span aria-live="polite">{done ? "12 matches" : "Finding matches"}</span>
        </div>
        <div>
          <Button onClick={() => setDone((x) => !x)} size="sm" type="button" variant="secondary">
            {done ? "Search again" : "Show results"}
          </Button>
        </div>
      </Demo>
      <Demo note={'variant="drop": a drop stretches, lets a bead fall and rounds again.'} title="Liquid drop">
        <div className="grid justify-items-center gap-2 text-center">
          <Spinner done={done} variant="drop" />
          <p aria-live="polite" className="text-[13px] font-medium text-[var(--ds-gray-1000)]">{done ? "Your report is ready" : "Loading your report"}</p>
        </div>
      </Demo>
    </div>
  );
}

const DROP_STATES = [
  { word: "Idle", color: "var(--ds-gray-700)" },
  { word: "Running", color: "var(--ds-blue-700)" },
  { word: "Done", color: "var(--ds-green-700)" },
  { word: "Failed", color: "var(--ds-red-700)" },
];

/** StatusDot variant="ferro" in a list: click a row and its drop falls into place in the new state's light. */
export function FerroDropList() {
  const [states, setStates] = useState([2, 1, 0]);
  return (
    <ol className="grid gap-1">
      {["Ingest", "Transform", "Publish"].map((name, k) => {
        const st = DROP_STATES[states[k]];
        return (
          <li key={name}>
            <button
              className="grid w-full grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-left text-[13px] text-[var(--ds-gray-1000)] outline-none hover:bg-[var(--ds-gray-alpha-100)] focus-visible:shadow-[var(--ds-focus-ring)]"
              onClick={() => setStates((s) => s.map((v, i) => (i === k ? (v + 1) % DROP_STATES.length : v)))}
              type="button"
            >
              <StatusDot color={st.color} variant="ferro" />
              <span className="truncate">Slot {k + 1} · {name}</span>
              <span aria-live="polite" className="text-[12px] text-[var(--ds-gray-900)]">{st.word}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Gauge variant="vessel": small glasses that fill to the value. */
export function VesselGaugeDemo() {
  const [spike, setSpike] = useState(false);
  return (
    <Demo note={'Gauge variant="vessel". The level springs and sways once when it changes.'} title="Filling vessel">
      <div className="flex flex-wrap items-end justify-center gap-8">
        <Gauge color={spike ? "var(--ds-red-700)" : "var(--ds-teal-700)"} label="CPU" word={spike ? "High" : "Normal"} unit="%" value={spike ? 93 : 68} variant="vessel" />
        <Gauge color="var(--ds-green-700)" label="Readiness" word="Ready" unit="%" value={86} variant="vessel" />
      </div>
      <div className="flex justify-center">
        <Button aria-pressed={spike} onClick={() => setSpike((x) => !x)} size="sm" type="button" variant="secondary">
          {spike ? "Calm it down" : "Spike CPU"}
        </Button>
      </div>
    </Demo>
  );
}

/** The calm fields that replace dense dot grids: ferrofluid drop (default), sparse dot field, pool of light. */
export function CalmFieldDemo() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Demo note="Default. One drop leans toward your pointer." title="Ferrofluid drop">
        <CalmField height={150} />
      </Demo>
      <Demo note={'variant="sparse": only the dots near your pointer light up.'} title="Sparse dot field">
        <CalmField height={150} variant="sparse" />
      </Demo>
      <Demo note={'variant="pool": a soft light under a frosted panel.'} title="Pool of light">
        <CalmField height={150} variant="pool">
          <b className="text-[14px] font-semibold text-[var(--ds-gray-1000)]">Drop files to upload</b>
          <span className="text-[13px] text-[var(--ds-gray-900)]">PDF or PNG, up to 25 MB each</span>
        </CalmField>
      </Demo>
    </div>
  );
}

/** FerroVessel: a small vessel of ferrofluid beside a number. */
export function FerroVesselDemo() {
  const [v, setV] = useState(72);
  return (
    <div className="grid items-end gap-4 rounded-[12px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="grid gap-2">
        <p className="text-[13px] text-[var(--ds-gray-900)]">Storage used</p>
        <p className="text-[30px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-[var(--ds-gray-1000)]">{v}%</p>
        <p className="max-w-[34ch] text-[13px] leading-5 text-[var(--ds-gray-900)]">
          of 50 GB. A small vessel of ferrofluid; hover it and a few cones rise under your pointer.
        </p>
        <div>
          <Button onClick={() => setV((x) => (x === 72 ? 38 : 72))} size="sm" type="button" variant="secondary">
            {v === 72 ? "Free up space" : "Fill it again"}
          </Button>
        </div>
      </div>
      <FerroVessel label="Storage used" value={v} />
    </div>
  );
}

/** Frame cost of every ferrofluid accent on the page, measured live (main thread: simulation + submit). */
export function FerroPerfNote() {
  const [rows, setRows] = useState<FrameStats[]>([]);
  useEffect(() => {
    resetFerroStats();
    const id = window.setInterval(() => setRows(ferroStats()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const running = rows.filter((r) => r.frames > 0);
  const total = running.reduce((s, r) => s + (r.running ? r.cpuAvg : 0), 0);
  return (
    <div aria-live="off" className="text-[12px] leading-5 text-[var(--ds-gray-900)]">
      <p>
        Ferrofluid accents on this page: {rows.length}, drawn through one shared WebGL context
        {rows[0] ? ` (${rows[0].renderer})` : ""}. Main thread now: {total.toFixed(2)} ms a frame for the ones on screen.
      </p>
      {running.length ? (
        <ul className="mt-1 flex flex-wrap gap-x-4">
          {running.map((r, i) => (
            <li key={i}>
              {r.name}: {r.cpuAvg.toFixed(2)} ms avg, {r.cpuP95.toFixed(2)} ms p95, {r.beads} beads{r.running ? "" : " (paused)"}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
