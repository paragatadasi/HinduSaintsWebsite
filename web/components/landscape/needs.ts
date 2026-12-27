import { filesOf, type Files } from "@/components/pictures/picture";
import { NIGHT, SEA, SUN, WATER } from "@/components/sky/scene";
import { getArt } from "@/lib/library";
import { DARK } from "./marks";

/** What the page of an experience shows first to somebody who walks into it from its door (components/pictures/ahead.tsx). */
export async function neededIn(slug: string): Promise<Files[]> {
  if (slug !== "constellation") return [];
  const [night, ...sea] = await Promise.all([NIGHT, ...SEA].map((path) => getArt(path as `/art/${string}`)));
  return [filesOf(night, DARK), ...sea.map((layer) => filesOf(layer, WATER)), { src: SUN }];
}
