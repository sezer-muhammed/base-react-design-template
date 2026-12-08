"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import {
  isLivingBackgroundPack,
  livingBackgroundOverride,
  livingBackgroundPackNames,
  type LivingBackgroundController,
  type LivingBackgroundPack,
  type LivingBackgroundStats,
} from "@/components/living-background";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ContactCard } from "@/components/ui/contact-card";
import { DataPanel } from "@/components/ui/data-panel";
import { FerroPerfNote, FerroVesselDemo } from "./liquid-demos";
import { DotField, DotHistogram } from "@/components/ui/dot-charts";
import { Magnetic } from "@/components/ui/magnetic";
import { StatusSignal } from "@/components/ui/status-signal";
import { SectionHeader, Surface } from "@/components/ui/surface";
import { Segmented } from "@/components/ui/toggle";
import { appearanceConfig } from "@/config/site";
import { logBins } from "@/lib/dot-scale";

type PackChoice = LivingBackgroundPack | "off";

const packLabels: Record<PackChoice, string> = { off: "Off", sea: "Sea", sky: "Sky" };
const choices: PackChoice[] = ["off", ...livingBackgroundPackNames];

/**
 * Asks the root LivingBackground for a pack while `active`, and gives the request back otherwise (and on
 * leaving), so the site's own setting is in charge everywhere else. With no choice nothing is asked.
 */
export function usePackRequest(initial: PackChoice | undefined, active = true) {
  const [choice, setChoice] = useState<PackChoice | undefined>(initial);
  useEffect(
    () => (choice === undefined || !active ? undefined : livingBackgroundOverride.request(choice === "off" ? null : choice)),
    [choice, active],
  );
  return [choice ?? appearanceConfig.livingBackground ?? "off", setChoice] as const;
}

/** ?pack=sea|sky|off on the page URL (old /atmosphere?pack=… links land here); the sea when none is given. */
function packFromUrl(): PackChoice {
  if (typeof window === "undefined") return "sea";
  const pack = new URLSearchParams(window.location.search).get("pack");
  return pack === "off" ? "off" : isLivingBackgroundPack(pack ?? undefined) ? (pack as LivingBackgroundPack) : "sea";
}

/** True while the element with this id overlaps the viewport. */
function useOnScreen(id: string) {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const element = document.getElementById(id);
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, [id]);
  return onScreen;
}

function controller(): LivingBackgroundController | null {
  const holder = document.querySelector(".living-background") as (HTMLElement & { livingBackground?: LivingBackgroundController }) | null;
  return holder?.livingBackground ?? null;
}

/* ---------- frost and light ---------- */

export function FrostShowcase() {
  return (
    <div className="grid gap-4">
      <div className="catalog-adaptive-grid">
        <Surface className="overflow-hidden" tone="raised">
          <SectionHeader summary="Opaque. Nothing behind it shows through." title="Raised surface" />
          <p className="p-4 text-[13px] leading-5 text-[var(--ds-gray-900)]">
            Use it for controls, menus and dialogs, where what sits behind should never compete.
          </p>
        </Surface>
        <Surface className="overflow-hidden" tone="frost">
          <SectionHeader summary="Translucent, blurred and a little more saturated." title="Frosted surface" />
          <p className="p-4 text-[13px] leading-5 text-[var(--ds-gray-900)]">
            Use it for content over a living background. A creature behind it becomes a patch of soft colour, never
            a pattern under the words.
          </p>
        </Surface>
        <Card className="lift" tone="frost">
          <CardHeader action={<StatusSignal color="var(--ds-green-700)" variant="pill">live</StatusSignal>}>
            <CardTitle>Frosted card</CardTitle>
            <CardDescription>Card tone=&quot;frost&quot;, with the hover lift on a calm spring.</CardDescription>
          </CardHeader>
          <p className="text-[13px] leading-5 text-[var(--ds-gray-900)]">Hover it: it rises 4 px and settles.</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DataPanel padded summary="DataPanel tone=&quot;frost&quot;: the same panel, glass instead of paper." title="Release health" tone="frost">
          <dl className="grid grid-cols-3 gap-3 text-[13px]">
            {[
              ["Uptime", "99.98%", "var(--ds-green-700)"],
              ["Error rate", "0.4%", "var(--ds-amber-700)"],
              ["Deploys", "12", "var(--ds-blue-700)"],
            ].map(([term, value, color]) => (
              <div key={term}>
                <dt className="flex items-center gap-1.5 text-[var(--ds-gray-900)]">
                  <StatusSignal color={color} variant="dot" />
                  {term}
                </dt>
                <dd className="mt-1 text-[22px] font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </DataPanel>

        <div className="light-leak" style={{ "--c1": "var(--ds-teal-700-value)", "--c2": "var(--ds-purple-700-value)" } as React.CSSProperties}>
          <Card className="h-full" tone="frost">
            <CardHeader>
              <CardTitle>Light leak</CardTitle>
              <CardDescription>
                Coloured light spills from behind the card and stops at its edge, so the text on the glass stays
                neutral. Two hues, set per card.
              </CardDescription>
            </CardHeader>
            <ButtonLink href="#atmosphere" icon={ArrowRight} variant="secondary">See it over the sea</ButtonLink>
          </Card>
        </div>
      </div>

      <div className="grid gap-2 py-2">
        <h3 className="frost-ground frost-hug text-[20px] font-semibold">Text on the page carries a halo</h3>
        <p className="frost-ground frost-hug max-w-2xl text-[14px] leading-6 text-[var(--ds-gray-900)]">
          Headings and intros that sit between cards have no box. A feathered blur hugs the words instead: invisible
          on an empty page, and when something passes behind, it goes soft under the text rather than through it.
        </p>
      </div>
    </div>
  );
}

/* ---------- the living background ---------- */

const formatMs = (v: number) => `${v.toFixed(2)} ms`;

/**
 * On the one-page showroom the pack runs only while its zone (the atmosphere part of the page) is on screen:
 * one pack at a time, and nothing moving behind the rest of the page. The reader's pick is kept for the next
 * visit to the zone.
 */
export function LivingBackgroundShowcase({ zoneId = "atmosphere" }: { zoneId?: string }) {
  const [initialPack] = useState(packFromUrl);
  const onScreen = useOnScreen(zoneId);
  const [choice, setChoice] = usePackRequest(initialPack, onScreen);
  const [stats, setStats] = useState<LivingBackgroundStats | null>(null);
  const [held, setHeld] = useState(false);
  const requested = useSyncExternalStore(livingBackgroundOverride.subscribe, livingBackgroundOverride.get, () => undefined);
  const live = requested === undefined ? appearanceConfig.livingBackground : requested;

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setStats(controller()?.stats() ?? null), 1000);
    return () => window.clearInterval(id);
  }, [live]);

  const gather = () => {
    const target = document.getElementById("living-target");
    const c = controller();
    if (!target || !c) return;
    const box = target.getBoundingClientRect();
    if (c.gather(box.left + window.scrollX + box.width / 2, box.top + window.scrollY + box.height / 2)) setHeld(true);
  };
  const resume = () => { controller()?.resume(); setHeld(false); };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Surface className="overflow-hidden" tone="frost">
        <SectionHeader
          action={
            <Segmented
              onChange={(next) => { setChoice(next); setHeld(false); }}
              options={choices.map((value) => ({ label: packLabels[value], value }))}
              value={choice}
            />
          }
          summary="Off by default. One setting turns a pack on for every page; a page can ask for another."
          title="Pick a pack"
        />
        <div className="grid gap-3 p-4 text-[13px] leading-5 text-[var(--ds-gray-900)]">
          <p>
            <strong className="font-semibold text-[var(--ds-gray-1000)]">Sea</strong> — sharks on a towed spine that
            hunt the pointer and, about once a minute, circle it in a frenzy; crabs that scuttle sideways and raise
            their claws when a shark comes close.
          </p>
          <p>
            <strong className="font-semibold text-[var(--ds-gray-1000)]">Sky</strong> — a murmuration where each bird
            watches its seven nearest neighbours, and a hawk that soars above it, stoops at the pointer, and casts a
            shadow that shows how high it flies.
          </p>
          <p>
            Every creature is dot pixel art: the size of a dot is its shading. With reduced motion you get one still
            frame. A hidden tab stops the loop, and creatures far from the screen are not drawn.
          </p>
        </div>
      </Surface>

      <Card id="living-target" tone="frost">
        <CardHeader
          action={
            held ? (
              <Button onClick={resume} size="sm" variant="secondary">Let them go</Button>
            ) : (
              <Button disabled={!live} onClick={gather} size="sm" variant="secondary">Gather behind this card</Button>
            )
          }
        >
          <CardTitle>Measured, not guessed</CardTitle>
          <CardDescription>
            Gather the creatures behind this card to check the text over the densest part of them. Frame cost is
            script time: moving every creature for a sixtieth of a second, then painting the ones near the screen.
          </CardDescription>
        </CardHeader>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-3">
          {[
            ["Frame at 60 fps", stats ? formatMs(stats.stepPer60 + stats.paint) : "—"],
            ["Paint per frame", stats ? formatMs(stats.paint) : "—"],
            ["Worst frame", stats ? formatMs(stats.worst) : "—"],
            ["Creatures", stats ? String(stats.creatures) : "—"],
            ["Drawn now", stats ? String(stats.drawn) : "—"],
            ["Pixel ratio", stats ? String(stats.dpr) : "—"],
          ].map(([term, value]) => (
            <div key={term}>
              <dt className="text-[var(--ds-gray-900)]">{term}</dt>
              <dd className="mt-0.5 text-[18px] font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

/* ---------- patterns ---------- */

// Deterministic sample data: package sizes in kB spread over five orders of magnitude.
function samplePackageSizes() {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 1800 }, () => {
    const u = random() + random() + random() + random(); // roughly normal, 0…4
    return 10 ** (0.4 + (u / 4) * 4.4);
  });
}
const sizeBins = logBins(samplePackageSizes(), 2);
const formatKb = (kb: number) => (kb >= 1000 ? `${(kb / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} MB` : `${Math.round(kb)} kB`);

const projectGroups = [
  { color: "var(--ds-green-700)", count: 1284, label: "Shipped" },
  { color: "var(--ds-blue-700)", count: 412, label: "In review" },
  { color: "var(--ds-amber-700)", count: 236, label: "Blocked" },
  { color: "var(--ds-red-700)", count: 58, label: "Abandoned" },
  { count: 610, label: "Not triaged" },
];

/** Contact card and the magnetic call to action. */
export function ContactShowcase() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ContactCard email="hello@example.com" place="Pittsburgh, PA" timeZone="America/New_York">
        Got a problem worth solving, a role, or an idea to bounce around? Write, and you will hear back within a day.
      </ContactCard>
      <Card tone="frost">
        <CardHeader>
          <CardTitle>Magnetic call to action</CardTitle>
          <CardDescription>
            The one button that matters leans toward the pointer and springs back when it leaves. Nothing moves on
            touch screens or with reduced motion.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap items-center gap-3 py-6">
          <Magnetic>
            <ButtonLink href="#contact" icon={ArrowRight} variant="primary">Start a project</ButtonLink>
          </Magnetic>
          <ButtonLink href="#reference" variant="ghost">Read the docs</ButtonLink>
        </div>
      </Card>
    </div>
  );
}

/** DotField and DotHistogram: totals as a crowd of a few hundred dots. */
export function DotChartsShowcase() {
  return (
    <div className="grid gap-4">
      <Card tone="frost">
        <CardHeader>
          <CardTitle>Every project this year, by status</CardTitle>
          <CardDescription>
            A total as a crowd of a few hundred dots, each standing for a round number of projects. They pour in by
            status, drift slowly, and part where you point; neighbours of the same colour flow together like drops of
            ferrofluid. The legend keeps the exact numbers.
          </CardDescription>
        </CardHeader>
        <DotField groups={projectGroups} label="Projects this year by status" unitLabel="projects" />
        <div className="mt-4">
          <FerroPerfNote />
        </div>
      </Card>

      <FerroVesselDemo />

      <Card tone="frost">
        <CardHeader>
          <CardTitle>Package sizes run from a few kB to tens of MB</CardTitle>
          <CardDescription>A dot histogram on a log scale: each stack is half an octave wide, and named packages are pinned to the axis.</CardDescription>
        </CardHeader>
        <DotHistogram
          bins={sizeBins}
          format={formatKb}
          label="Packages by size"
          marks={[
            { label: "Icon set", value: 48 },
            { label: "Editor", value: 2400 },
            { label: "Maps SDK", value: 21000 },
          ]}
          unitLabel="packages"
        />
      </Card>
    </div>
  );
}
