import { filesOf, type Files } from "@/components/pictures/picture";
import { NIGHT, SEA, SUN, WATER } from "@/components/sky/scene";
import { PAINTED, PRINT, type Print } from "@/components/water/scene";
import { getArt } from "@/lib/library";
import { DARK } from "./marks";

/** The pictures the way into the pond is made of, as the browser asks for them. */
export async function printOfPond() {
  const files = Object.entries(PRINT).map(async ([name, { src, sizes }]) => [name, filesOf(await getArt(src), sizes)]);
  return Object.fromEntries(await Promise.all(files)) as Record<Print, Files>;
}

/** What the page of an experience shows first to somebody who walks into it from its door (components/pictures/ahead.tsx). */
export async function neededIn(slug: string): Promise<Files[]> {
  if (slug === "lotus-pond") {
    const water = Object.values(PAINTED).map(async ({ src, sizes, media }) => ({ ...filesOf(await getArt(src), sizes), media }));
    return [...Object.values(await printOfPond()), ...await Promise.all(water)];
  }
  if (slug !== "constellation") return [];
  const [night, ...sea] = await Promise.all([NIGHT, ...SEA].map((path) => getArt(path as `/art/${string}`)));
  return [filesOf(night, DARK), ...sea.map((layer) => filesOf(layer, WATER)), { src: SUN }];
}
