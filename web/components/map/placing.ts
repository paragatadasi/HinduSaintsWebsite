/**
 * Where the pictures stand on a map. Many places lie closer together than their pictures are wide, so a picture stands
 * beside its place and a line leads to it. Every picture tries the positions around its place and takes the best one,
 * until nobody wants to move any more. The same places always lead to the same map.
 */
import { distance, type Frame, type Spot } from "./projection";

type Options = {
  /** How wide a picture is. All of them are square. */
  size: number;
  /** Pictures stay in here. */
  room: Frame;
  /** Points a picture should not cover, if there is any other way. */
  points?: Spot[];
  /** How far it stays away from them, and from its own place. Without a number, a little. */
  clear?: number;
  /** Parts of the map that belong to something else: a title, a smaller map. */
  taken?: Frame[];
};

/** The middle of every picture, in the order of the places. */
export function placePictures(places: Spot[], { size, room, points = [], clear, taken = [] }: Options): Spot[] {
  const gap = size * 0.12;
  const positions = Array.from({ length: 24 * 14 }, (_, index) => {
    const angle = ((index % 24) * Math.PI) / 12;
    const far = size * (0.8 + Math.floor(index / 24) * 0.15);
    return { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
  });
  const placed = [...places];
  const costOf = (at: Spot, index: number) => {
    const place = places[index];
    const own = square(at, size);
    let cost = distance(at, place) / size;
    cost += 60 * outside(own, room);
    for (const frame of taken) cost += 60 * shared(own, frame, gap);
    if (holds(own, place, clear ?? gap)) cost += 20;
    for (const point of points) if (point !== place && holds(own, point, clear ?? gap / 2)) cost += 1.6;
    places.forEach((other, position) => {
      if (position === index) return;
      const theirs = square(placed[position], size);
      cost += 40 * shared(own, theirs, gap);
      if (crosses(place, at, theirs)) cost += 5;
      if (crosses(other, placed[position], own)) cost += 5;
      if (meets(place, at, other, placed[position])) cost += 4;
    });
    return cost;
  };

  for (let round = 0; round < 12; round += 1) {
    let moved = false;
    places.forEach((place, index) => {
      let best = placed[index];
      let least = costOf(best, index);
      for (const { x, y } of positions) {
        const at = { x: place.x + x, y: place.y + y };
        const cost = costOf(at, index);
        if (cost < least - 0.001) [best, least, moved] = [at, cost, true];
      }
      placed[index] = best;
    });
    if (!moved) break;
  }
  return placed.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }));
}

/** Where a name hangs on what it names. "above-right" begins at the left edge of the picture and runs on to the right. */
export type Side = "above" | "below" | "right" | "left" | "above-right" | "above-left" | "below-right" | "below-left";

type Named = {
  name: string;
  /** A picture or a dot, and how wide it is. */
  at: Spot;
  size: number;
};

type NameOptions = {
  room: Frame;
  /** The size of the type in units of the map. On a phone the map is small and the type is not, so ask for that. */
  letter: number;
  pictures?: Frame[];
  points?: Spot[];
  taken?: Frame[];
  /** All names are seen at once, so they keep out of each other's way. */
  together?: boolean;
};

/** The side on which each name covers least. The first one that is free is the best. */
export function placeNames(marks: Named[], { room, letter, pictures = [], points = [], taken = [], together }: NameOptions): Side[] {
  const others = [...pictures, ...taken];
  return marks.map(({ name, at, size }) => {
    const width = (name.length * 0.48 + 1) * letter;
    const height = 1.5 * letter;
    const half = size / 2;
    const [across, above, below] = [-width / 2, -half - height, half];
    const sides: Record<Side, Spot> = {
      above: { x: across, y: above },
      below: { x: across, y: below },
      "above-right": { x: -half, y: above },
      "above-left": { x: half - width, y: above },
      "below-right": { x: -half, y: below },
      "below-left": { x: half - width, y: below },
      right: { x: half, y: -height / 2 },
      left: { x: -half - width, y: -height / 2 }
    };
    const ranked = (Object.keys(sides) as Side[]).map((side, index) => {
      const own: Frame = { x: at.x + sides[side].x, y: at.y + sides[side].y, width, height };
      const covered = others.reduce((sum, frame) => sum + shared(own, frame), 0);
      const cost = 0.02 * index + 3 * covered + 6 * outside(own, room) + 0.12 * points.filter((point) => holds(own, point, 0)).length;
      return { side, own, cost };
    }).toSorted((one, other) => one.cost - other.cost);
    if (together) others.push(ranked[0].own);
    return ranked[0].side;
  });
}

export const square = ({ x, y }: Spot, size: number): Frame => ({ x: x - size / 2, y: y - size / 2, width: size, height: size });

/** How much of the first frame the second one covers, 0 to 1 and a little more. */
export function shared(one: Frame, other: Frame, gap = 0) {
  const wide = Math.min(one.x + one.width, other.x + other.width) - Math.max(one.x, other.x) + gap;
  const high = Math.min(one.y + one.height, other.y + other.height) - Math.max(one.y, other.y) + gap;
  return wide > 0 && high > 0 ? (wide * high) / (one.width * one.height) : 0;
}

const outside = (one: Frame, room: Frame) =>
  (Math.max(0, room.x - one.x) + Math.max(0, one.x + one.width - room.x - room.width) + Math.max(0, room.y - one.y) + Math.max(0, one.y + one.height - room.y - room.height)) / one.width;

const holds = ({ x, y, width, height }: Frame, point: Spot, margin: number) =>
  point.x > x - margin && point.x < x + width + margin && point.y > y - margin && point.y < y + height + margin;

/** Does the line from one point to another run across this picture? */
function crosses(from: Spot, to: Spot, frame: Frame) {
  const { x, y, width, height } = frame;
  const corners = [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];
  return holds(frame, from, 0) || corners.some((corner, index) => meets(from, to, corner, corners[(index + 1) % 4]));
}

/** Do two lines cross? */
function meets(from: Spot, to: Spot, start: Spot, end: Spot) {
  const side = (a: Spot, b: Spot, c: Spot) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  return side(from, to, start) !== side(from, to, end) && side(start, end, from) !== side(start, end, to);
}
