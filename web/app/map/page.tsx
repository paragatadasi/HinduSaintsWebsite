import type { Metadata } from "next";
import { nameOfPlace, shapeOfPlace, spotOfPlace } from "@/components/map/drawn";
import { placePictures } from "@/components/map/placing";
import type { Frame, Spot } from "@/components/map/projection";
import { BUNDLE } from "@/components/map/reach";
import { lifeOf } from "@/components/map/years";
import { groupBy } from "@/lib/group-by";
import { getCollections, getEssays, getNetwork, getPlaces, getStories, type Place, type Saint } from "@/lib/library";
import { shared } from "@/lib/share";
import { Atlas } from "./atlas";
import type { AtlasPlace, AtlasSaint } from "./living";

export const generateMetadata = async (): Promise<Metadata> => ({ title: "Across India", description: "The places the saints belong to, on one map.", openGraph: await shared("map") });

export default async function MapPage() {
  const [places, stories, essays, collections, { relations }] = await Promise.all([getPlaces(), getStories(), getEssays(), getCollections(), getNetwork()]);
  const readings = [...stories, ...essays, ...collections];
  const people = new Map(places.flatMap((place) => place.saints).map((saint) => [saint.slug, saint]));
  /** How often each of them appears, in what can be read and in the lives of others. */
  const known = groupBy([...readings.flatMap(({ saints }) => saints.map(({ slug }) => slug)), ...relations.flatMap(({ between }) => between)], (slug) => slug);
  const told = new Set(readings.flatMap((reading) => reading.places.map(({ slug }) => slug)));
  const pins = pinsFor(places);
  return (
    <Atlas
      places={places.map((place) => ({ ...cardOf(place, known), more: Boolean(place.text) || told.has(place.slug), pin: pins.get(place.slug) }))}
      saints={Object.fromEntries([...people].map(([slug, saint]) => [slug, personOf(saint)]))}
    />
  );
}

/** Portraits stand beside so many places. With more of them, nobody would see the country any more. */
const MOST = 32;
/** They may reach a little into the margin, but not into the words below the south-eastern coast. */
const ROOM: Frame = { x: -60, y: 0, width: 1020, height: 1000 };
const WORDS: Frame = { x: 355, y: 915, width: 380, height: 85 };

/**
 * Every place that can be drawn. Those whose page tells something have their portraits on the map, the ones with most
 * saints first. All others are dots, and their portraits come when somebody points at them.
 */
function pinsFor(places: Place[]): Map<string, { spot: Spot; at?: Spot }> {
  const drawn = places.flatMap((place) => {
    const spot = spotOfPlace(place);
    return spot ? [{ ...place, spot }] : [];
  });
  const shown = drawn.filter(({ picture, text }) => picture || text).toSorted((one, other) => other.saints.length - one.saints.length).slice(0, MOST);
  const beside = placePictures(shown.map(({ spot }) => spot), { size: BUNDLE, room: ROOM, points: drawn.map(({ spot }) => spot), taken: [WORDS] });
  return new Map(drawn.map(({ slug, spot }) => [slug, { spot, at: beside[shown.findIndex((place) => place.slug === slug)] }]));
}

/** Whoever is known best comes first, because a place shows only three faces on the map. */
function cardOf(place: Place, known: Map<string, unknown[]>): Omit<AtlasPlace, "more"> {
  const { slug, href, scope, ground, picture, summary, saints } = place;
  const often = (saint: string) => known.get(saint)?.length ?? 0;
  return { slug, href, ...nameOfPlace(place), state: scope === "state", shape: shapeOfPlace(place), ground, picture, summary, saints: saints.map((saint) => saint.slug).toSorted((one, other) => often(other) - often(one)) };
}

const personOf = (saint: Saint): AtlasSaint => {
  const { name, shortName, href, ground, portrait, dates } = saint;
  return { name, shortName, href, ground, portrait, dates, ...lifeOf(saint) };
};
