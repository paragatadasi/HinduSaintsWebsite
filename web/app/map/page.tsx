import type { Metadata } from "next";
import { nameOfPlace, shapeOfPlace, spotOfPlace } from "@/components/map/drawn";
import { placeNames, placePictures, square } from "@/components/map/placing";
import { distance, dotOf } from "@/components/map/projection";
import { lifeOf, turningYears } from "@/components/map/years";
import { getPlaces, getReadingsAbout, type Place, type Saint } from "@/lib/library";
import { Atlas, type AtlasPlace, type AtlasSaint } from "./atlas";

/** How wide a print and the sun around a chosen dot are, in units of the map. */
const SIZES = { print: 112, sun: 106 };

export const metadata: Metadata = { title: "Across India", description: "The places the saints belong to, on one map." };

export default async function MapPage() {
  const places = await getPlaces();
  const people = new Map(places.flatMap((place) => place.saints).map((saint) => [saint.slug, saint]));
  const pins = pinsFor(places);
  return (
    <Atlas
      places={await Promise.all(places.map(async (place) => ({ ...(await cardOf(place)), pin: pins.get(place.slug) })))}
      saints={Object.fromEntries([...people].map(([slug, saint]) => [slug, personOf(saint)]))}
      years={turningYears([...people.values()].map(lifeOf))}
      sizes={SIZES}
    />
  );
}

/** Units of the drawing, about 125 km. On a phone, whatever lies closer together shares one finger. */
const CLOSE = 36;
/** As many saints make a place large enough for a name of its own on the map. */
const MANY = 6;
/** Prints and names may reach a little into the margin, but not into the title at the upper left. */
const ROOM = { x: -60, y: 5, width: 1020, height: 990 };
const TITLE = { x: -540, y: -20, width: 520, height: 440 };

/** Every place that can be drawn, with its print, its name and its neighbours. */
function pinsFor(places: Place[]): Map<string, AtlasPlace["pin"]> {
  const drawn = places.flatMap((place) => {
    const spot = spotOfPlace(place);
    return spot ? [{ slug: place.slug, name: nameOfPlace(place).title, picture: place.picture, saints: place.saints.length, spot }] : [];
  });
  const points = drawn.map(({ spot }) => spot);

  const pictured = drawn.filter(({ picture }) => picture);
  const beside = placePictures(pictured.map(({ spot }) => spot), { size: SIZES.print, room: ROOM, points, taken: [TITLE] });
  const prints = new Map(pictured.map(({ slug, picture }, index) => [slug, { picture: picture!, at: beside[index] }]));

  // Without a print to look at, the map says the names of the places that most saints belong to.
  const large = pictured.length ? [] : drawn.filter(({ saints }) => saints >= MANY).toSorted((one, other) => other.saints - one.saints);
  const names = { room: { ...ROOM, x: -110, width: 1120 }, letter: 42, pictures: beside.map((at) => square(at, SIZES.print)), points, taken: [TITLE] };
  const standing = placeNames(large.map(({ name, saints, spot }) => ({ name, at: spot, size: dotOf(saints) })), { ...names, together: true });
  const others = placeNames(drawn.map(({ slug, name, spot }) => ({ name, at: prints.get(slug)?.at ?? spot, size: prints.has(slug) ? 1.1 * SIZES.print : SIZES.sun })), names);

  return new Map(drawn.map((place, index) => [place.slug, {
    spot: place.spot,
    print: prints.get(place.slug),
    side: standing[large.indexOf(place)] ?? others[index],
    named: large.includes(place) ? "close" : undefined,
    near: drawn
      .filter((other) => other !== place && distance(other.spot, place.spot) < CLOSE)
      .toSorted((one, other) => distance(one.spot, place.spot) - distance(other.spot, place.spot))
      .slice(0, 4)
      .map(({ slug }) => slug)
  }]));
}

async function cardOf(place: Place): Promise<AtlasPlace> {
  const { slug, href, scope, ground, picture, summary, text, saints } = place;
  const more = Boolean(text) || (await getReadingsAbout("places", slug)).length > 0;
  return { slug, href, ...nameOfPlace(place), state: scope === "state", shape: shapeOfPlace(place), ground, picture, summary, more, saints: saints.map((saint) => saint.slug) };
}

const personOf = (saint: Saint): AtlasSaint => {
  const { name, shortName, href, ground, portrait, dates } = saint;
  return { name, shortName, href, ground, portrait, dates, ...lifeOf(saint) };
};
