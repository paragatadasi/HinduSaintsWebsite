/** What a map needs to know about a place of the library. */
import type { Place } from "@/lib/library/records";
import { spotOf, type Spot } from "./projection";

/**
 * Where a place is drawn. A whole state is no point. "Puri/Navadwip" is recorded halfway between the two towns, where
 * neither of them is, so it stays off the map until an editor has decided.
 */
export const spotOfPlace = ({ slug, scope, at }: Pick<Place, "slug" | "scope" | "at">): Spot | undefined =>
  (at && scope === "place" && slug !== "puri-navadwip" ? spotOf(at) : undefined);

/** "Shegaon, Buldhana District" is Shegaon, and the rest says where that is. */
export function nameOfPlace({ name, region }: Pick<Place, "name" | "region">) {
  const [title, ...rest] = name.split(", ");
  return { title, region: region ?? (rest.join(", ") || undefined) };
}

/** The shapes of whole states in india.svg. The archive has one of them under two spellings, and Bengal is no state today. */
const SHAPES: Record<string, string> = { uttarkhand: "uttarakhand", bengal: "" };
export const shapeOfPlace = ({ slug, scope }: Pick<Place, "slug" | "scope">) => (scope === "state" && (SHAPES[slug] ?? slug)) || undefined;

/** Most places have no position yet. */
export const isDrawn = (place: Place) => Boolean(spotOfPlace(place) ?? shapeOfPlace(place));
