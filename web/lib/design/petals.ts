/**
 * The petals on the way into the Lotus Pond (app/experiences/lotus-pond/arrival.ts). The painted lotus of the print opens until
 * it is a full flower that is seen from above. Its petals turn on along the same curve, each to a place of its own on the water,
 * where it comes down upright and becomes the lotus of one saint. This file says where all of them are at every moment, in
 * pixels and in milliseconds since the first movement.
 */
import { between } from "./landscape";
import { calm, part, type Spot } from "./way-in";

/** Where each petal is painted in the blossom, a drawing of 1000 × 690: its foot, its length, how far it leans, its place from back to front, and its breadth for its length. */
const PAINTED = ([
  [372.5, 471.5, 370.8, -76.1, 4, 0.48], [475, 482, 346.7, -120.9, 5, 0.47], [311, 449, 342.4, -32.1, 2, 0.53], [429, 372.5, 305.8, -8.5, 3, 0.8],
  [575, 345, 334.4, 8.2, 2, 0.56], [756, 350, 285.3, 9.4, 1, 0.55], [672.5, 452.5, 380.1, 54.9, 3, 0.42], [533, 495, 361.5, 107.9, 5, 0.49],
  [665, 425, 269.9, 9.8, 5, 0.55], [500, 491, 190.4, 13.7, 7, 0.77], [440, 479.5, 263.6, -34, 8, 0.56], [540, 493.5, 263.7, 40.8, 9, 0.56]
] as const).map(([x, y, long, leans, layer, broad]) => ({ x, y, long, leans, layer, broad }));
/** The heart of that drawing. Everything turns around it. */
export const HEART: Spot = { x: 500, y: 440 };

/**
 * The full flower has two rings: the long petals of the back outside, the short ones in front inside. Where there are more
 * saints than petals, the others come out from `behind` these. `foot` and `long` are parts of the measure, and by `turn` a ring has turned.
 */
const RINGS = [
  { own: [1, 0, 2, 4, 5, 6, 7], behind: [7, 1, 6, 0], foot: 0.072, long: 0.335, turn: 96, lands: 1420 },
  { own: [10, 3, 8, 9, 11], behind: [11, 10, 8, 9], foot: 0.02, long: 0.225, turn: 118, lands: 1560 }
];
/** So many of the saints stand close to the middle, and their petals in the inner ring. */
const INNER = 0.375;
/** The flower is full. From here all of them turn on by about as much, and come down within this time. */
export const FULL = 1300;
const SPIN = 104;
const LANDING = 420;

/** Somebody's lotus: the foot of its bud on the water, how wide it is, and whether it is white. */
export type Lotus = Spot & { wide: number; pale: boolean };
type Scene = {
  width: number;
  height: number;
  /** The heart of the painted blossom at first, how large one unit of its drawing is there, and how far it leans on its stem. */
  blossom: Spot & { unit: number; leans: number };
  /** The middle of the water, and when the heart is there. */
  middle: Spot;
  settles: number;
  /** The breadth that everything here is a part of. */
  measure: number;
  /** How near the water is, up to 1. */
  near: (time: number) => number;
};
/** The foot of a petal, how far it leans, how long and how slim it is, how flat it lies on the water, and how far it has turned to the side. */
export type Pose = Spot & { leans: number; long: number; slim: number; flat: number; side: number };
export type Petal<One extends Lotus = Lotus> = { of: One; painted: number; layer: number; lands: number; at: (time: number) => Pose };

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const nearestTurn = (degrees: number, to: number) => degrees - 360 * Math.round((degrees - to) / 360);

/* ---------------------------------------------------------------- one way, by way of a third place */

/** A place, its speed, and how its speed changes, with times in seconds. */
type Motion = [place: number, speed: number, change: number];

/** From one motion to another in this time, as a curve of the fifth degree. */
const curveOf = ([p, v, a]: Motion, [P, V, A]: Motion, time: number) => {
  const d = P - p - v * time - (a * time * time) / 2, e = V - v - a * time, f = A - a;
  const three = (10 * d - 4 * e * time + (f * time * time) / 2) / time ** 3, four = (-15 * d + 7 * e * time - f * time * time) / time ** 4, five = (6 * d - 3 * e * time + (f * time * time) / 2) / time ** 5;
  return {
    at: (s: number) => p + s * (v + s * (a / 2 + s * (three + s * (four + s * five)))),
    /** What changes next at both of its ends, so that two of them can be joined. */
    begins: [6 * three, 24 * four], ends: [6 * three + 24 * four * time + 60 * five * time * time, 24 * four + 120 * five * time]
  };
};

/**
 * The smoothest way from one motion to another through a third place, without slowing down there: two curves, joined so that
 * nobody can feel where. What the speed is in between, and how it changes, follows from that.
 */
export function through(from: Motion, first: number, place: number, second: number, to: Motion) {
  const both = (speed: number, change: number) => [curveOf(from, [place, speed, change], first), curveOf([place, speed, change], to, second)] as const;
  const gap = (speed: number, change: number) => {
    const [before, after] = both(speed, change);
    return [before.ends[0] - after.begins[0], before.ends[1] - after.begins[1]];
  };
  const rest = gap(0, 0), bySpeed = gap(1, 0).map((value, index) => value - rest[index]), byChange = gap(0, 1).map((value, index) => value - rest[index]);
  const whole = bySpeed[0] * byChange[1] - bySpeed[1] * byChange[0];
  const [before, after] = both((rest[1] * byChange[0] - rest[0] * byChange[1]) / whole, (rest[0] * bySpeed[1] - rest[1] * bySpeed[0]) / whole);
  return (seconds: number) => (seconds <= 0 ? from[0] : seconds < first ? before.at(seconds) : seconds < first + second ? after.at(seconds - first) : to[0]);
}

/** The motion of a measure at one moment. */
const motionOf = (measure: (time: number) => number, time: number): Motion => {
  const [before, now, after] = [time - 20, time, time + 20].map(measure);
  return [now, (after - before) / 0.04, (after - 2 * now + before) / 0.0004];
};

/* ---------------------------------------------------------------- the flower */

/** The heart of the flower, from the blossom of the print to the middle of the water. */
export const heartOf = ({ blossom, middle, settles }: Pick<Scene, "blossom" | "middle" | "settles">) => (time: number): Spot => {
  const gone = calm(part(time, 0, settles));
  return { x: between(blossom.x, middle.x, gone), y: between(blossom.y, middle.y, gone) };
};

/** Lays out the ring and turns it until no path crosses another: around the flower they stand in the same order as the saints around the water. */
function ringOf<One extends Lotus>({ own, behind, turn }: (typeof RINGS)[number], lotuses: Array<{ of: One; round: number }>) {
  const count = lotuses.length, gap = 360 / count;
  if (!count) return [];
  const petals = Array.from({ length: count }, (_, index) => {
    const isGuest = index >= own.length, painted = isGuest ? behind[(index - own.length) % behind.length] : own[index], { leans } = PAINTED[painted];
    return { painted, isGuest, order: leans + (isGuest ? Math.sign(leans) / 2 : 0) };
  }).toSorted((one, other) => one.order - other.order);
  const round = lotuses.toSorted((one, other) => one.round - other.round), slot = (index: number) => turn + (index - (count - 1) / 2) * gap;
  const ways = petals.map((_, shift) => {
    const turns = petals.map((__, index) => nearestTurn(round[(index + shift) % count].round - slot(index), SPIN)), mean = turns.reduce((sum, one) => sum + one, 0) / count;
    return { shift, turns, mean, cost: Math.abs(mean - SPIN) + (Math.max(...turns) - Math.min(...turns)) / 2 };
  });
  const { shift, turns, mean } = ways.reduce((best, way) => (way.cost < best.cost ? way : best)), leans = Math.max(-gap / 2, Math.min(gap / 2, mean - SPIN));
  return petals.map((petal, index) => ({ ...petal, of: round[(index + shift) % count].of, full: slot(index) + leans, end: slot(index) + turns[index] }));
}

/** A petal for each of them. */
export function petalsFor<One extends Lotus>(lotuses: One[], scene: Scene): Array<Petal<One>> {
  const { width, height, blossom, middle, measure, near } = scene, heart = heartOf(scene), seconds = FULL / 1000;
  const byFar = lotuses.map((of) => ({ of, far: Math.hypot((of.x - middle.x) / width, (of.y - middle.y) / height), round: (Math.atan2(of.x - middle.x, middle.y - of.y) * 180) / Math.PI }))
    .toSorted((one, other) => one.far - other.far), inner = Math.round(lotuses.length * INNER);

  return RINGS.flatMap((ring, isInner) => {
    const theirs = isInner ? byFar.slice(0, inner) : byFar.slice(inner);
    return ringOf(ring, theirs).map(({ painted, isGuest, of, full, end }, index): Petal<One> => {
      const { long, layer, broad, ...foot } = PAINTED[painted], lands = FULL + ring.lands + (((index * 3) % theirs.length) / theirs.length) * LANDING, rest = lands / 1000 - seconds;
      const leans = foot.leans + blossom.leans, first = rad(leans), tilt = rad(blossom.leans), [x, y] = [(foot.x - HEART.x) * blossom.unit, (foot.y - HEART.y) * blossom.unit];
      const [across, down] = [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)];
      /** How long a petal is when it stands for the bud. */
      const bud = of.wide * (of.pale ? 0.355 : 0.49), far = Math.hypot(of.x - middle.x, of.y - middle.y);

      // It is the arm of a spiral: its angle around the heart, its foot along that arm and beside it, and its length.
      const turn = through([leans, 0, 0], seconds, full, rest, [end, 0, 0]);
      const along = through([across * Math.sin(first) - down * Math.cos(first), 0, 0], seconds, ring.foot * measure, rest, motionOf((time) => far * near(time), lands));
      const beside = through([across * Math.cos(first) + down * Math.sin(first), 0, 0], seconds, 0, rest, [0, 0, 0]);
      const grows = through([Math.log(long * (isGuest ? 0.93 : 1) * blossom.unit), 0, 0], seconds, Math.log(ring.long * measure * (1 + 0.05 * Math.sin(index * 2.4))), rest, motionOf((time) => Math.log(bud * near(time)), lands));
      const slim = Math.min(1, 0.56 / broad), side = index % 2 ? 1 : -1;
      /** How much further it turns than its path does, until it stands upright. Always the same way round as the flower. */
      const more = ((((60 - end) % 360) + 360) % 360) - 60;

      return {
        of, painted, lands, layer: 2 * layer - (isGuest ? 1 : 0),
        at: (time) => {
          const { x: left, y: top } = heart(time);
          if (time >= lands) return { x: between(middle.x, of.x, near(time)), y: between(middle.y, of.y, near(time)), leans: end + more, long: bud * near(time), slim, flat: 1, side: 0 };
          // Until the flower is full it points away from the heart. Then it turns on, now around its own middle, and comes down upright.
          const now = turn(time / 1000), angle = rad(now), away = along(time / 1000), next = beside(time / 1000), length = Math.exp(grows(time / 1000));
          const own = calm(part(time, FULL, lands)), swing = 16 * (own * (1 - own)) ** 2, flat = 1 - 0.2 * swing, turned = rad(now + more * own);
          const centre = {
            x: left + away * Math.sin(angle) + next * Math.cos(angle) + (length / 2) * (1 - own) * Math.sin(angle),
            y: top - away * Math.cos(angle) + next * Math.sin(angle) - (length / 2) * ((1 - own) * Math.cos(angle) + own)
          };
          return { x: centre.x - (length / 2) * flat * Math.sin(turned), y: centre.y + (length / 2) * flat * Math.cos(turned), leans: now + more * own, long: length, slim: between(1, slim, own), flat, side: 34 * side * swing };
        }
      };
    });
  });
}

/** How large the blossom is on its way into the full flower, in units of its drawing. `ends` is what the gold at its heart shrinks to. */
export const swellOf = ({ blossom, measure }: Pick<Scene, "blossom" | "measure">, ends: number) => {
  const grows = through([Math.log(blossom.unit), 0, 0], FULL / 1000, Math.log((RINGS[0].long * measure) / 340), 1.8, [Math.log(ends), 0, 0]);
  return (time: number) => Math.exp(grows(time / 1000));
};

/* ---------------------------------------------------------------- how they are painted */

/** All of them lie on one sheet, five beside each other: twelve red ones, the gold of the heart, and twelve white ones. */
export const SHEET = { across: 5, down: 5, gold: 12, pale: 13 };
/** One of its places. A petal is 332 long there, and its foot lies in the middle, 346 down. */
export const PLACE = { width: 340, height: 360, long: 332, foot: 346 };
/** The gold of the heart begins in the corner of its place, and turns around this point of it. */
export const GOLD: Spot = { x: 148, y: 250 };

/** The heart of the full flower, from above: gold threads with their ends, and seven seeds. Rings of dashes draw all of it. */
export const SEEDS = `<svg viewBox="-60 -60 120 120" fill="none"><g stroke="#d9992b"><circle r="36" stroke-width="32" stroke-dasharray="1.7 12.437"/><circle r="32" stroke-width="24" stroke-dasharray="1.7 10.866" transform="rotate(11.25)"/></g><g stroke="#f7c65a" stroke-width="6.2" stroke-linecap="round"><circle r="52" stroke-dasharray="0 20.42"/><circle r="44" stroke-dasharray="0 17.279" transform="rotate(11.25)"/></g><circle r="26" fill="#e9b13a" stroke="#fbeab6" stroke-width="1.6"/><circle r="15.5" stroke="#8f5a17" stroke-width="6.6" stroke-linecap="round" stroke-dasharray="0 13.913"/><circle r="3.3" fill="#8f5a17"/></svg>`;
