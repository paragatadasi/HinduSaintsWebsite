/** Whom somebody means who points at the map of the saints, and where the name stands then. In units of the map (projection.ts). */
import { square } from "./placing";
import { distance, type Frame, type Spot } from "./projection";

/** How wide one portrait on the map is. They are upright, four to five. */
export const SLIP = 52;
/** The room for the portraits of one place, up to three of them. */
export const BUNDLE = 86;
/** How much larger they are when their place was chosen, and when it comes forward below a mouse or a finger. */
export const LARGER = { chosen: 1.25, near: 1.95 };
/** A mouse has to come as close as this. A finger that slides over the map always means somebody. */
export const REACH = 156;

/** A place already in front is let go a little later, so it never flickers between two neighbours. */
const HOLD = 13;

/** A place, and where its portraits stand. */
export type Pinned = { slug: string; spot: Spot; at: Spot };

export function nearestTo<Place extends Pinned>(point: Spot, places: Place[], reach = Infinity, holding?: string): Place | undefined {
  let [found, least]: [Place | undefined, number] = [undefined, reach];
  for (const place of places) {
    const far = Math.min(distance(point, place.spot), distance(point, place.at)) - (place.slug === holding ? HOLD : 0);
    if (far < least) [found, least] = [place, far];
  }
  return found;
}

/** Names stay on the sheet. It reaches a little beyond the country. */
const SHEET: Frame = { x: -54, y: -12, width: 1008, height: 1016 };
/** How far a finger covers the map above the point it touches, in pixels. */
const FINGER = 54;

type Name = { width: number; height: number };
/** Where a finger is, and how many units of the map one pixel holds. */
export type Finger = Spot & { unit: number };
type Sight = { faces: number; near: boolean; finger?: Finger };

/**
 * The middle of a name. It stands below its portraits, unless it covers less on another side or at a corner: the dot of its
 * own place, its own portraits, those of others. Above a finger, so that somebody can read it.
 */
export function standOf({ spot, at }: Pick<Pinned, "spot" | "at">, others: Spot[], name: Name, { faces, near, finger }: Sight): Spot {
  const larger = near ? LARGER.near : LARGER.chosen;
  const up = 0.68 * SLIP * larger;
  const wide = SLIP * larger * (faces > 2 ? 1.02 : faces > 1 ? 0.82 : 0.56);
  const [half, high] = [name.width / 2, name.height / 2];
  const inside = (x: number) => Math.max(SHEET.x + half, Math.min(SHEET.x + SHEET.width - half, x));
  if (finger) return { x: inside(at.x), y: Math.max(SHEET.y + high, Math.min(at.y - up - high, finger.y - FINGER * finger.unit - high)) };

  const own: Frame = { x: at.x - wide, y: at.y - up, width: 2 * wide, height: 2 * up };
  const [below, above, aside] = [at.y + up + high, at.y - up - high, half - wide];
  const sides = [
    { x: at.x, y: below },
    { x: at.x, y: above },
    { x: at.x + wide + half, y: at.y },
    { x: at.x - wide - half, y: at.y },
    { x: at.x + aside, y: below },
    { x: at.x - aside, y: below },
    { x: at.x + aside, y: above },
    { x: at.x - aside, y: above }
  ];
  const costs = sides.map(({ x, y }, index) => {
    const box: Frame = { x: inside(x) - half, y: y - high, width: name.width, height: name.height };
    const beyond = box.y < SHEET.y || box.y + box.height > SHEET.y + SHEET.height;
    // In front of everything else it covers what it likes, but it jumps to another side only for a good reason.
    return index * (near ? 170 : 26)
      + (beyond ? 1e6 : 0)
      + covered(box, square(spot, 80)) * (near ? 0.6 : 4)
      + covered(box, own) * 6
      + others.reduce((sum, other) => sum + covered(box, square(other, BUNDLE)), 0) * (near ? 0.5 : 1);
  });
  const { x, y } = sides[costs.indexOf(Math.min(...costs))];
  return { x: inside(x), y };
}

const covered = (one: Frame, other: Frame) =>
  Math.max(0, Math.min(one.x + one.width, other.x + other.width) - Math.max(one.x, other.x)) * Math.max(0, Math.min(one.y + one.height, other.y + other.height) - Math.max(one.y, other.y));
