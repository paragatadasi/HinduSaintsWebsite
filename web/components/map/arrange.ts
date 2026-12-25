/** Arranges the places of one life on the paper map of a profile (paper-map.tsx). */
import type { Place } from "@/lib/library/records";
import { nameOfPlace, spotOfPlace } from "./drawn";
import type { MapPlace, Sizes } from "./india-map";
import { placeNames, placePictures, shared, square } from "./placing";
import { COUNTRY, INDIA, partAround, within, type Frame, type Spot } from "./projection";

export type PaperMapView = {
  /** The part of India to show. */
  part: Frame;
  places: MapPlace[];
  sizes: Sizes;
  /** Where the small India stands, in units of the map. A map of the whole country needs none. */
  corner?: Frame;
};

/** Larger than on the map of all places, because there are only a few. */
const SIZES = { print: 168, sun: 74 };
/** The small India, and how far it stays away from the edge. */
const SMALL = { width: 150, height: 167, away: 26 };

export function arrangePaperMap(places: Place[]): PaperMapView {
  const drawn = places.flatMap((place) => {
    const spot = spotOfPlace(place);
    return spot ? [{ place, spot }] : [];
  });
  const part = partAround(drawn.map(({ spot }) => spot));
  const room = { x: 0, y: 0, width: INDIA.width, height: (INDIA.width * part.height) / part.width };
  const points = drawn.map(({ spot }) => within(spot, part));
  const corner = part === COUNTRY ? undefined : freeCorner(room, points);
  const taken = corner ? [corner] : [];

  const pictured = drawn.flatMap(({ place }, index) => (place.picture ? [{ slug: place.slug, picture: place.picture, spot: points[index] }] : []));
  const beside = placePictures(pictured.map(({ spot }) => spot), { size: SIZES.print, room: inside(room, 40), points, clear: 0.6 * SIZES.sun, taken });
  const prints = new Map(pictured.map(({ slug, picture }, index) => [slug, { picture, at: beside[index] }]));
  const names = drawn.map(({ place }, index) => {
    const print = prints.get(place.slug);
    return { name: nameOfPlace(place).title, at: print?.at ?? points[index], size: print ? 1.1 * SIZES.print : SIZES.sun };
  });
  const sides = placeNames(names, { room, letter: 38, pictures: beside.map((at) => square(at, SIZES.print)), points, taken, together: true });

  return {
    part,
    corner,
    sizes: SIZES,
    places: drawn.map(({ place }, index) => ({ slug: place.slug, name: names[index].name, spot: points[index], side: sides[index], saints: place.saints.length, print: prints.get(place.slug), named: "clear" }))
  };
}

const inside = ({ x, y, width, height }: Frame, by: number): Frame => ({ x: x + by, y: y + by, width: width - 2 * by, height: height - 2 * by });

/** The first corner without a place in it. */
function freeCorner({ width, height }: Frame, points: Spot[]) {
  const [left, right, top, bottom] = [SMALL.away, width - SMALL.width - SMALL.away, SMALL.away, height - SMALL.height - SMALL.away];
  const corners = [[right, bottom], [left, bottom], [right, top], [left, top]].map(([x, y]) => ({ x, y, width: SMALL.width, height: SMALL.height }));
  return corners.find((corner) => points.every((point) => !shared(corner, square(point, 1.5 * SIZES.sun)))) ?? corners[0];
}
