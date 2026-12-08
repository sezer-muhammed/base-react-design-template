"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { currentTheme, subscribeTheme } from "@/lib/theme";
import { startLivingBackground, type LivingBackgroundController } from "./engine/runtime";
import { livingBackgroundOverride } from "./override";
import { livingBackgroundPacks, type LivingBackgroundPack } from "./packs";

const look = () => (currentTheme() === "dark" ? "night" : "day");
const noBody = () => null;
const theBody = () => document.body;
const subscribeNothing = () => () => {};

/**
 * Creatures that live on the page, behind the content: one small canvas per creature, in page space.
 * Off by default. Mount once in the root layout with the site's pack (src/config/site.ts → livingBackground);
 * a page can ask for another pack, or none, through livingBackgroundOverride.
 * The holder is portalled into <body> (its containing block), so it spans the whole page whatever wraps it.
 * Content over it should be frosted (.frost, tone="frost") and text that sits on the page should carry the
 * halo (.frost-ground); measure contrast over the creatures, not over the empty page.
 */
export function LivingBackground({ pack: defaultPack, budgetMs, maxDpr }: {
  /** The site's pack; null or undefined keeps the background off. */
  pack?: LivingBackgroundPack | null;
  budgetMs?: number;
  maxDpr?: number;
}) {
  const requested = useSyncExternalStore(livingBackgroundOverride.subscribe, livingBackgroundOverride.get, () => undefined);
  const pack = requested === undefined ? defaultPack ?? null : requested;
  const body = useSyncExternalStore(subscribeNothing, theBody, noBody);
  const ref = useRef<HTMLDivElement>(null);

  // Runs again once the portal exists (body is null during hydration), and whenever the pack changes.
  useEffect(() => {
    const holder = ref.current;
    if (!holder || !pack) return;
    let controller: LivingBackgroundController | null = null, gone = false, stopTheme = () => {};
    livingBackgroundPacks[pack]().then((factory) => {
      if (gone) return;
      controller = startLivingBackground(holder, factory, { look: look(), budgetMs, maxDpr });
      // Reachable for measurement and contrast checks: document.querySelector(".living-background").livingBackground
      (holder as HTMLDivElement & { livingBackground?: LivingBackgroundController }).livingBackground = controller;
      stopTheme = subscribeTheme(() => controller?.setLook(look()));
    });
    return () => {
      gone = true;
      stopTheme();
      controller?.stop();
    };
  }, [body, pack, budgetMs, maxDpr]);

  if (!body || !pack) return null;
  return createPortal(<div aria-hidden="true" className="living-background" data-pack={pack} ref={ref} />, body);
}
