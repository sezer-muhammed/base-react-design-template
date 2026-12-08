"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { useOnScreen, useReducedMotion } from "@/components/ui/charts/chart-kit";
import { GlassTag } from "@/components/ui/glass-tag";
import { LiveIndicator } from "@/components/ui/live-indicator";
import { StatusDot, StatusSignal } from "@/components/ui/status-signal";
import { FerroDropList } from "./liquid-demos";

/** Status as light, in one place: capsules, the row-edge light and the light dot, live, and the frosted tag. */
export function SignalShowcase() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Block title="Badge" note="A light capsule: the word stays neutral, the state glows softly around it.">
        <ul className="grid gap-2.5">
          {[
            ["Billing API", "var(--ds-green-700)", "Active"],
            ["Vendor review", "var(--ds-amber-700)", "Medium risk"],
            ["Release 2.4", "var(--ds-blue-700)", "Ready"],
          ].map(([name, color, word]) => (
            <li className="flex items-center justify-between gap-3 text-[13px]" key={name}>
              <span>{name}</span>
              <StatusSignal color={color} variant="pill">{word}</StatusSignal>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="green">Governed</Badge>
          <Badge tone="red">Blocked</Badge>
          <Badge tone="gray">Draft</Badge>
        </div>
      </Block>

      <Block title="Status in a list" note="By default the state is a light on the row's left edge. The light dot and the ferrofluid drop are the other looks.">
        <ol className="grid gap-1.5">
          {checklist.map(([n, title, word, color]) => (
            <li className="relative grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 overflow-hidden rounded-[10px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] py-2 pl-3.5 pr-2.5" key={n}>
              <StatusDot color={color} />
              <Num>{n}</Num>
              <span className="truncate text-[13px]">{title}</span>
              <span className="text-[12px] text-[var(--ds-gray-900)]">{word}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 mb-1.5 text-[12px] text-[var(--ds-gray-900)]">Light dot</p>
        <ol className="grid gap-1">
          {checklist.map(([n, title, word, color]) => (
            <li className="grid grid-cols-[18px_8px_minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 py-1.5" key={n}>
              <Num>{n}</Num>
              <StatusDot color={color} variant="light" />
              <span className="truncate text-[13px]">{title}</span>
              <span className="text-[12px] text-[var(--ds-gray-900)]">{word}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 mb-1.5 text-[12px] text-[var(--ds-gray-900)]">Ferrofluid drop: click a row to change its state</p>
        <FerroDropList />
      </Block>

      <LiveBlock />

      <Block title="Tag" note="A frosted tag that follows the theme, the same on the page and on a picture.">
        <div className="flex flex-wrap gap-2">
          <GlassTag>Glass tag</GlassTag>
          <GlassTag>Blur edge</GlassTag>
          <GlassTag>Soft light</GlassTag>
        </div>
        <div className="relative mt-3 h-[104px] overflow-hidden rounded-[12px]">
          <DuskPicture />
          <div className="absolute inset-x-2.5 bottom-2.5 flex flex-wrap gap-1.5">
            <GlassTag>Bosphorus</GlassTag>
            <GlassTag>Golden hour</GlassTag>
          </div>
        </div>
      </Block>
    </div>
  );
}

const checklist = [
  ["01", "API contract design", "Done", "var(--ds-green-700)"],
  ["02", "Data model review", "Active", "var(--ds-blue-700)"],
  ["03", "Load test plan", "Blocked", "var(--ds-red-700)"],
] as const;

function Block({ children, note, title }: { children: ReactNode; note: string; title: string }) {
  return (
    <section className="min-w-0">
      <h4 className="text-[13px] font-semibold">{title}</h4>
      <p className="mb-3 mt-0.5 text-[12px] leading-5 text-[var(--ds-gray-900)]">{note}</p>
      {children}
    </section>
  );
}

function Num({ children }: { children: ReactNode }) {
  return <span className="text-[12px] text-[var(--ds-gray-900)] [font-variant-numeric:tabular-nums]">{children}</span>;
}

/** A pretend stream for the live demos: it runs only while the block is on screen and motion is allowed. */
function useDemoStream(ref: React.RefObject<HTMLElement | null>) {
  const onScreen = useOnScreen(ref);
  const reduced = useReducedMotion();
  const [values, setValues] = useState(() => seedValues());
  const [events, setEvents] = useState(() => ({ count: 1284, at: Date.now() - 2000 }));

  useEffect(() => {
    if (!onScreen || reduced) return;
    const beat = window.setInterval(() => setValues((v) => [...v.slice(1), nextValue(v[v.length - 1])]), 1300);
    let land = 0;
    const schedule = () => {
      land = window.setTimeout(() => {
        setEvents((e) => ({ count: e.count + 1 + Math.floor(Math.random() * 4), at: Date.now() }));
        schedule();
      }, 6000 + Math.random() * 3000);
    };
    schedule();
    return () => { window.clearInterval(beat); window.clearTimeout(land); };
  }, [onScreen, reduced]);

  return { events, values };
}

function seedValues() {
  const out = [42];
  let seed = 7;
  for (let k = 1; k < 23; k++) {
    seed = (seed * 16807) % 2147483647;
    out.push(nextValue(out[k - 1], seed / 2147483647));
  }
  return out;
}

function nextValue(prev: number, r = Math.random()) {
  return Math.max(24, Math.min(60, prev + (r - 0.5) * 12));
}

function LiveBlock() {
  const ref = useRef<HTMLElement>(null);
  const { events, values } = useDemoStream(ref);
  const [live, setLive] = useState(true);
  return (
    <section className="min-w-0" ref={ref}>
      <h4 className="text-[13px] font-semibold">Live</h4>
      <p className="mb-3 mt-0.5 text-[12px] leading-5 text-[var(--ds-gray-900)]">
        One ring of light leaves the dot every few seconds. A flowing line and the time since the last update are the other looks.
      </p>
      <div className="frost rounded-[12px] border border-[var(--ds-gray-alpha-300)] px-3 py-2.5">
        <div className="flex items-center justify-between border-b border-[var(--ds-gray-alpha-300)] pb-2">
          <span className="text-[13px] font-semibold">Orders</span>
          <button
            aria-label={live ? "Live. Pause the feed" : "Paused. Resume the feed"}
            className="rounded-[6px] px-1 text-left outline-none focus-visible:shadow-[var(--ds-focus-ring)]"
            onClick={() => setLive((v) => !v)}
            type="button"
          >
            <LiveIndicator live={live} />
          </button>
        </div>
        {[
          ["#4821 · Paid", "$84.00"],
          ["#4820 · Paid", "$212.50"],
          ["#4819 · Refunded", "$19.90"],
        ].map(([order, amount]) => (
          <p className="mt-1.5 flex justify-between text-[12.5px] text-[var(--ds-gray-900)]" key={order}>
            <span>{order}</span>
            <span className="[font-variant-numeric:tabular-nums]">{amount}</span>
          </p>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <LiveIndicator caption="Last 30 seconds" unit="req/s" values={values} variant="heartbeat" />
        <LiveIndicator
          detail={`${events.count.toLocaleString("en-US")} events today`}
          updatedAt={events.at}
          variant="ago"
        />
      </div>
    </section>
  );
}

/** A drawn dusk scene (no photo file): sky, a low sun, two hill lines and water. */
function DuskPicture() {
  return (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 300 160">
      <defs>
        <linearGradient id="sig-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5f86b8" />
          <stop offset=".55" stopColor="#d9a98a" />
          <stop offset="1" stopColor="#f1c58f" />
        </linearGradient>
        <radialGradient cx=".68" cy=".52" id="sig-sun" r=".32">
          <stop offset="0" stopColor="#fff3d6" />
          <stop offset=".25" stopColor="#ffd59a" stopOpacity=".9" />
          <stop offset="1" stopColor="#ffd59a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sig-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8a7f86" />
          <stop offset="1" stopColor="#2d3346" />
        </linearGradient>
      </defs>
      <rect fill="url(#sig-sky)" height="160" width="300" />
      <rect fill="url(#sig-sun)" height="160" width="300" />
      <path d="M0 92 C40 78 70 84 104 74 C140 64 168 80 204 76 C240 72 268 82 300 78 V160 H0Z" fill="#6c6a7e" opacity=".75" />
      <path d="M0 104 C50 96 86 104 130 98 C170 92 210 102 300 96 V160 H0Z" fill="#45465c" />
      <rect fill="url(#sig-sea)" height="50" width="300" y="110" />
    </svg>
  );
}
