/**
 * The road of a pilgrimage. Scrolling is walking: this says how far somebody has to go for every part of it, and what they see
 * at any point. Between two places they walk, then the deity rises, then they stay and read. Everything on the page is placed
 * from this one number, so a wheel, a finger, a key and a button all lead along the same way.
 */
import { between, clamp, ease } from "./landscape";

/** One part of the road, in pixels from its beginning. A place is counted from 1, and 0 is the opening. */
export type Stretch = { kind: "walk" | "rise" | "stay"; place: number; from: number; to: number };

type Road = {
  /** How many pages there are after the opening. The last one is the way back. */
  places: number;
  /** The height of the window, which is the measure of everything. */
  height: number;
  /** How much longer each text is than its place on the page, in pixels. It moves up while people scroll. */
  over: number[];
  /** For people who asked for less movement, one place simply gives way to the next. */
  calm?: boolean;
};

export function roadOf({ places, height, over, calm }: Road): Stretch[] {
  const road: Stretch[] = [];
  const add = (kind: Stretch["kind"], place: number, length: number) => {
    const from = road.at(-1)?.to ?? 0;
    road.push({ kind, place, from, to: from + length });
  };
  add("stay", 0, over[0] + height * 0.12);
  for (let place = 1; place <= places; place += 1) {
    const last = place === places;
    add("walk", place, height * (calm ? 0.3 : 0.95));
    add("rise", place, height * (calm ? 0.3 : last ? 0.2 : 0.45));
    add("stay", place, over[place] + height * (last ? 0.15 : 0.32));
  }
  return road;
}

/** Where somebody begins to read at a place. */
export const startOf = (road: Stretch[], place: number) => (place ? road.find((stretch) => stretch.kind === "stay" && stretch.place === place)!.from + 1 : 0);

/** The last point at a place before the way goes on. */
export const endOf = (road: Stretch[], place: number) => Math.max(0, road.find((stretch) => stretch.kind === "stay" && stretch.place === place)!.to - 1);

export function stretchAt(road: Stretch[], y: number) {
  const stretch = road.find(({ to }) => y < to) ?? road.at(-1)!;
  return { stretch, part: clamp((y - stretch.from) / (stretch.to - stretch.from)) };
}

export type Moment = {
  /** Where the land is: 2 at the second place, and 2.5 halfway to the third. */
  at: number;
  /** The place somebody is at. Halfway it is the next one. */
  place: number;
  /** How far the deity of each place has risen. Those that are not named here have not. */
  risen: Record<number, number>;
  /** What is seen of the words of a place, from 0 to 1, how far they have moved up, and how far they still lie from their own line. */
  words: Record<number, { seen: number; up: number; off: number }>;
};

/** What somebody sees at one point of the road. */
export function momentAt(road: Stretch[], y: number, { height, over, calm }: Pick<Road, "height" | "over" | "calm">): Moment {
  const { stretch: { kind, place, from }, part } = stretchAt(road, y), last = place === road.at(-1)!.place;
  const t = calm && kind !== "stay" ? Number(part > 0.5) : part;
  // Words belong to a place. They leave when the walk begins, and come when the next place comes to rest.
  const here = { seen: 1, up: kind === "stay" ? clamp(y - from - height * 0.05, 0, over[place]) : 0, off: 0 };
  if (kind !== "walk") return { at: place, place, risen: { [place]: kind === "stay" || last ? 1 : ease(0, 1, t) }, words: { [place]: here } };
  const gone = 1 - ease(0, 0.2, t), come = ease(0.74, 1, t);
  return {
    at: between(place - 1, place, ease(0, 1, t)),
    place: t < 0.5 ? place - 1 : place,
    risen: { [place - 1]: 1 - ease(0, 0.6, t), [place]: last ? ease(0.5, 1, t) : 0 },
    words: { [place - 1]: { seen: gone, up: over[place - 1], off: -14 * (1 - gone) }, [place]: { seen: come, up: 0, off: 18 * (1 - come) } }
  };
}
