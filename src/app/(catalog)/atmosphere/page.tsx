import { isLivingBackgroundPack } from "@/components/living-background";
import { AtmosphereHero } from "@/components/showroom/atmosphere-showcase";
import { ShowroomPage } from "@/components/showroom/showroom-page";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pack } = await searchParams;
  // ?pack=sea|sky|off picks the pack this page starts with; the sea when none is given.
  const initialPack = pack === "off" ? "off" : isLivingBackgroundPack(pack) ? pack : "sea";
  return <ShowroomPage atmospherePack={initialPack} introSlot={<AtmosphereHero />} sections={["frost", "living", "patterns"]} />;
}
