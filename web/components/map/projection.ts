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
