/**
 * Where a latitude and a longitude lie on the drawing of India (india.svg). A unit of the drawing is about 3.5 km, and
 * the country has its true proportions: as degrees of longitude lie closer together in the north, the drawing takes
 * their distance from the middle of the country.
 */
export type Spot = { x: number; y: number };
/** A part of the drawing. */
export type Frame = Spot & { width: number; height: number };

export const INDIA: Frame = { x: 0, y: 0, width: 900, height: 1000 };

/** The upper left corner of the drawing. */
const NORTH = 37.5;
const WEST = 67.5;
/** Units in one degree of latitude. */
const DEGREE = 32;
const MIDDLE = 22.5;

export const spotOf = ({ latitude, longitude }: { latitude: number; longitude: number }): Spot => ({
  x: (longitude - WEST) * DEGREE * Math.cos((MIDDLE * Math.PI) / 180),
  y: (NORTH - latitude) * DEGREE
});

export const distance = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

/** A map that shows only a part of the drawing counts in the same units: it is 900 wide again. */
export const within = ({ x, y }: Spot, part: Frame): Spot => ({ x: ((x - part.x) * INDIA.width) / part.width, y: ((y - part.y) * INDIA.width) / part.width });

/** Width to height of a part. */
const RATIO = 5 / 4;
/** How wide a part is at least, about 1000 km. Any closer, and nobody would recognise the coast and the borders. */
const LEAST = 290;
/** The whole country in the shape of a part. */
export const COUNTRY: Frame = { x: -175, y: 0, width: 1250, height: 1000 };

/** The part of India in which some places lie, with room around them for their pictures. Far apart, it is the country. */
export function partAround(spots: Spot[]): Frame {
  const [left, right] = ends(spots.map(({ x }) => x));
  const [top, bottom] = ends(spots.map(({ y }) => y));
  const width = Math.max(LEAST, 1.5 * (right - left), 1.4 * RATIO * (bottom - top));
  const height = width / RATIO;
  if (!spots.length || height > 0.75 * COUNTRY.height) return COUNTRY;
  return { x: keep((left + right - width) / 2, width, INDIA.width), y: keep((top + bottom - height) / 2, height, INDIA.height), width, height };
}

/** Not more than a little beyond the edge of the country. */
const keep = (start: number, length: number, whole: number) => Math.min(whole - 0.88 * length, Math.max(-0.12 * length, start));

const ends = (values: number[]) => [Math.min(...values), Math.max(...values)];

/** How wide the dot of a place is, in units of the map: twice the saints make twice the surface. */
export const dotOf = (saints: number) => 10 + 5 * Math.sqrt(saints);
