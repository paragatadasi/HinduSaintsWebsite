/** What a map needs to know about a place of the library. */
import type { Place } from "@/lib/library/records";
import { spotOf, type Spot } from "./projection";

/** Where a place is drawn. A whole state is no point. */
export const spotOfPlace = ({ scope, at }: Pick<Place, "scope" | "at">): Spot | undefined => (at && scope === "place" ? spotOf(at) : undefined);

/** "Golconda, Hyderabad" is Golconda, and the rest says where that is. Its state comes last, unless the name has it already. That it is in India goes without saying. */
export function nameOfPlace({ name, region = "" }: Pick<Place, "name" | "region">) {
  const [title, ...rest] = name.replace(/, India$/, "").split(", ");
  const beside = rest.join(", ");
  return { title, region: (beside.includes(region) ? region || beside : [beside, region].filter(Boolean).join(", ")) || undefined };
}

/** The shapes of whole states in india.svg have the names of their places. */
export const shapeOfPlace = ({ slug, scope }: Pick<Place, "slug" | "scope">) => (scope === "state" ? slug : undefined);

/** Most places have no position yet. */
export const isDrawn = (place: Place) => Boolean(spotOfPlace(place) ?? shapeOfPlace(place));
