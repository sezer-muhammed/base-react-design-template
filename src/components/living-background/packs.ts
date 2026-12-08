import type { PackFactory } from "./engine/types";

/**
 * The packs a product can turn on. Each loads on demand, so a pack nobody turns on never ships to the reader.
 * To add a pack: a folder under packs/ that exports a PackFactory, and a line here.
 * To drop one: delete its folder and its line.
 */
export const livingBackgroundPacks = {
  sea: () => import("./packs/sea").then((m) => m.seaPack),
  sky: () => import("./packs/sky").then((m) => m.skyPack),
} satisfies Record<string, () => Promise<PackFactory>>;

export type LivingBackgroundPack = keyof typeof livingBackgroundPacks;

export const livingBackgroundPackNames = Object.keys(livingBackgroundPacks) as LivingBackgroundPack[];

export function isLivingBackgroundPack(value: unknown): value is LivingBackgroundPack {
  return typeof value === "string" && Object.hasOwn(livingBackgroundPacks, value);
}
