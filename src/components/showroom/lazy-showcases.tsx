"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { LazyMount, LoadingFootprint } from "@/components/showroom/lazy-mount";

/**
 * The showroom's heavier sections (charts, tables, motion, the living background, the composed examples…).
 * Each one is a separate chunk that is fetched only when its section comes near the viewport (LazyMount), so
 * the first load carries the shell, the intro and the light sections only.
 *
 * `estimates` hold each section's measured height, at 390 px wide (the larger number) and at 1440 px (the
 * smaller), with a straight line between them. They keep the anchors below a lazy section close to their final
 * place before it mounts. Re-measure after changing a section a lot (README, "Single-page showroom").
 */
const estimates = {
  theme: "clamp(363px, calc(1191px - 57.5vw), 967px)",
  typography: "clamp(969px, calc(1593px - 43.3vw), 1424px)",
  frost: "clamp(497px, calc(1242px - 51.7vw), 1040px)",
  actions: "clamp(912px, calc(2192px - 88.9vw), 1845px)",
  command: "clamp(624px, calc(1203px - 40.2vw), 1046px)",
  "form-system": "clamp(691px, calc(1798px - 76.9vw), 1498px)",
  controls: "clamp(1722px, calc(3539px - 126.2vw), 3047px)",
  uploads: "clamp(408px, calc(1044px - 44.2vw), 872px)",
  "data-tables": "clamp(1140px, calc(1348px - 14.5vw), 1292px)",
  workflows: "clamp(632px, calc(1149px - 35.9vw), 1009px)",
  graphs: "clamp(2044px, calc(4593px - 177.0vw), 3903px)",
  "dot-charts": "clamp(707px, calc(1024px - 22.0vw), 938px)",
  "story-charts": "clamp(2938px, calc(5501px - 178.0vw), 4807px)",
  "part-charts": "clamp(3009px, calc(4353px - 93.3vw), 3989px)",
  "crowd-charts": "clamp(2785px, calc(4014px - 85.3vw), 3681px)",
  "field-notes": "clamp(1255px, calc(1554px - 20.8vw), 1473px)",
  animation: "clamp(1377px, calc(3455px - 144.3vw), 2892px)",
  "motion-lab": "clamp(3465px, calc(6595px - 217.3vw), 5747px)",
  living: "clamp(319px, calc(1054px - 51.0vw), 855px)",
  contact: "clamp(347px, calc(646px - 20.8vw), 565px)",
  states: "clamp(270px, calc(989px - 49.9vw), 794px)",
  auth: "clamp(489px, calc(1769px - 88.9vw), 1422px)",
  jobs: "clamp(438px, calc(825px - 26.9vw), 720px)",
  realtime: "clamp(1077px, calc(1804px - 50.5vw), 1607px)",
  settings: "clamp(316px, calc(862px - 37.9vw), 714px)",
  "page-templates": "clamp(299px, calc(3024px - 189.2vw), 2286px)",
  examples: "clamp(2184px, calc(4968px - 193.3vw), 4214px)",
  usage: "clamp(329px, calc(1209px - 61.1vw), 971px)",
  reference: "clamp(1614px, calc(2135px - 36.2vw), 1994px)",
} as const;

export type LazySectionId = keyof typeof estimates;

const footprint = (id: LazySectionId) =>
  function Footprint() {
    return <LoadingFootprint estimate={estimates[id]} />;
  };

const sections: Record<LazySectionId, ComponentType> = {
  theme: dynamic(() => import("./starter-kit-showcases").then((m) => m.ThemeConfigShowcase), { ssr: false, loading: footprint("theme") }),
  typography: dynamic(() => import("./primitives-showcase").then((m) => m.TypeShowcase), { ssr: false, loading: footprint("typography") }),
  frost: dynamic(() => import("./atmosphere-showcase").then((m) => m.FrostShowcase), { ssr: false, loading: footprint("frost") }),
  actions: dynamic(() => import("./action-showcase").then((m) => m.ActionShowcase), { ssr: false, loading: footprint("actions") }),
  command: dynamic(() => import("./runtime-shelves").then((m) => m.CommandShelf), { ssr: false, loading: footprint("command") }),
  "form-system": dynamic(() => import("./starter-kit-showcases").then((m) => m.FormsShowcase), { ssr: false, loading: footprint("form-system") }),
  controls: dynamic(() => import("./primitives-showcase").then((m) => m.PrimitivesShowcase), { ssr: false, loading: footprint("controls") }),
  uploads: dynamic(() => import("./file-upload-showcase").then((m) => m.FileUploadShowcase), { ssr: false, loading: footprint("uploads") }),
  "data-tables": dynamic(() => import("./table-showcase").then((m) => m.TableShowcase), { ssr: false, loading: footprint("data-tables") }),
  workflows: dynamic(() => import("./starter-kit-showcases").then((m) => m.WorkflowShowcase), { ssr: false, loading: footprint("workflows") }),
  graphs: dynamic(() => import("./chart-showcase").then((m) => m.ChartShowcase), { ssr: false, loading: footprint("graphs") }),
  "dot-charts": dynamic(() => import("./atmosphere-showcase").then((m) => m.DotChartsShowcase), { ssr: false, loading: footprint("dot-charts") }),
  "story-charts": dynamic(() => import("./charts/story-charts").then((m) => m.StoryChartsShowcase), { ssr: false, loading: footprint("story-charts") }),
  "part-charts": dynamic(() => import("./charts/part-charts").then((m) => m.PartChartsShowcase), { ssr: false, loading: footprint("part-charts") }),
  "crowd-charts": dynamic(() => import("./charts/crowd-charts").then((m) => m.CrowdChartsShowcase), { ssr: false, loading: footprint("crowd-charts") }),
  "field-notes": dynamic(() => import("./charts/field-notes").then((m) => m.FieldNotesShowcase), { ssr: false, loading: footprint("field-notes") }),
  animation: dynamic(() => import("./motion-showcase").then((m) => m.MotionShowcase), { ssr: false, loading: footprint("animation") }),
  "motion-lab": dynamic(() => import("./motion-lab").then((m) => m.MotionLab), { ssr: false, loading: footprint("motion-lab") }),
  living: dynamic(() => import("./atmosphere-showcase").then((m) => m.LivingBackgroundShowcase), { ssr: false, loading: footprint("living") }),
  contact: dynamic(() => import("./atmosphere-showcase").then((m) => m.ContactShowcase), { ssr: false, loading: footprint("contact") }),
  states: dynamic(() => import("./runtime-shelves").then((m) => m.StateShelf), { ssr: false, loading: footprint("states") }),
  auth: dynamic(() => import("./runtime-shelves").then((m) => m.AuthShellShelf), { ssr: false, loading: footprint("auth") }),
  jobs: dynamic(() => import("./runtime-shelves").then((m) => m.JobMonitorShelf), { ssr: false, loading: footprint("jobs") }),
  realtime: dynamic(() => import("./realtime-showcase").then((m) => m.RealtimeShowcase), { ssr: false, loading: footprint("realtime") }),
  settings: dynamic(() => import("./runtime-shelves").then((m) => m.SettingsShelf), { ssr: false, loading: footprint("settings") }),
  "page-templates": dynamic(() => import("./starter-kit-showcases").then((m) => m.PageTemplatesShowcase), { ssr: false, loading: footprint("page-templates") }),
  examples: dynamic(() => import("@/components/examples/example-pages").then((m) => m.ExampleScreens), { ssr: false, loading: footprint("examples") }),
  usage: dynamic(() => import("./starter-kit-showcases").then((m) => m.UsageDocsShowcase), { ssr: false, loading: footprint("usage") }),
  reference: dynamic(() => import("@/components/docs/component-reference").then((m) => m.ComponentReference), { ssr: false, loading: footprint("reference") }),
};

const isLazySection = (id: string): id is LazySectionId => id in estimates;

/** The lazy body of section `id`; nothing for an id that is not a lazy section. */
export function LazySection({ id }: { id: string }) {
  if (!isLazySection(id)) return null;
  const Section = sections[id];
  return (
    <LazyMount estimate={estimates[id]}>
      <Section />
    </LazyMount>
  );
}
