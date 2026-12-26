import { aliveIn, type Life } from "@/components/map/years";
import type { Spot } from "@/components/map/projection";
import type { CoverSaint } from "@/components/pictures/cover";
import type { Ground, Picture } from "@/lib/library/schema";

export type AtlasSaint = CoverSaint & Life & { shortName: string };

export type AtlasPlace = {
  slug: string;
  title: string;
  region?: string;
  href: string;
  /** A whole state is no point on a map. Its shape is tinted instead. */
  state: boolean;
  shape?: string;
  ground: Ground;
  picture?: Picture;
  summary?: string;
  /** Its page has something to read, and tells more than the map can. */
  more: boolean;
  saints: string[];
  /** Absent for a place whose position is not known. */
  pin?: { spot: Spot; at?: Spot };
};

/** Everybody who belongs to a place, or everybody of them who was living in a year. */
export const livingIn = (place: AtlasPlace, saints: Record<string, AtlasSaint>, year?: number) => (year === undefined ? place.saints : place.saints.filter((slug) => aliveIn(saints[slug], year)));

/** What a place is found by, besides its name. */
export const aboutOf = ({ region, saints: here }: AtlasPlace, saints: Record<string, AtlasSaint>) => [region ?? "", ...here.map((slug) => saints[slug].shortName)];
