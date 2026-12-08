import { isLivingBackgroundPack, type LivingBackgroundPack } from "@/components/living-background/packs";

export const siteConfig = {
  description:
    "A production-minded foundation for building dashboards, content systems, and operational web apps.",
  name: "App Factory Base",
  shortName: "AFB",
  tagline: "Composable product foundations for teams that ship often",
} as const;

/**
 * Product-level configuration belongs here so a generated application can
 * rebrand the shell without changing reusable components.
 */
export const platformConfig = {
  product: {
    name: siteConfig.name,
    shortName: siteConfig.shortName,
    tagline: siteConfig.tagline,
  },
  release: {
    version: "0.1.0",
    channel: "stable" as const,
  },
  defaults: {
    theme: "system" as const,
    locale: "en-US" as const,
    timeZone: "UTC" as const,
  },
  flags: {
    showCatalog: true,
    enableRealtime: true,
    enableAuditLog: true,
  },
} as const;

export const frameworkBadges = [
  { color: "var(--ds-gray-1000)", label: "Next.js" },
  { color: "var(--ds-blue-700)", label: "Tailwind" },
  { color: "var(--ds-green-700)", label: "CVA" },
] as const;

const livingBackgroundFromEnv = process.env.NEXT_PUBLIC_LIVING_BACKGROUND;

/**
 * Look and feel that is a product decision, not a component's.
 * - livingBackground: creatures behind the page (components/living-background). Off by default; "sea" or "sky"
 *   turns a pack on for every page. NEXT_PUBLIC_LIVING_BACKGROUND=sea|sky sets it per deployment instead.
 *   Pages can still ask for another pack, or none, with livingBackgroundOverride.
 */
export const appearanceConfig: { livingBackground: LivingBackgroundPack | null } = {
  livingBackground: isLivingBackgroundPack(livingBackgroundFromEnv) ? livingBackgroundFromEnv : null,
};
