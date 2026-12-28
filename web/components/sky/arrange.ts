/**
 * Where everybody stands in the sky. Each person has a fixed place in one large chart of all lives. Around whoever is
 * in the middle, the others stand in the direction their place in the chart has from there. So the same person always
 * lies in the same direction from the same middle, and whoever walks to somebody on the right finds the one they came
 * from on the left.
 */
import { lineWidth } from "@/lib/design/names";
import { stepsFrom, wayBetween, type Ties } from "./network";

export type Point = [x: number, y: number];
export type Chart = Record<string, Point>;

/** A stage to arrange faces on. All lengths are parts of its width, which is 100. */
export type Shape = {
  /** Taller where so many belong to one life that they would not find room. */
  height: number;
  /** Diameters: in the middle, and one, two and three steps away. */
  faces: readonly number[];
  /** The size of the names. */
  type: number;
  /** Nothing to touch is smaller. */
  touch: number;
  /** The diameter of whoever waits at the edge while a circle is in focus. */
  waiting: number;
  /** What the circle leaves free for them at the sides, and above and below. Only arrange() says so. */
  aside?: Point;
  /** How many people it holds. Only somebody with more connections than that has more around them. */
  most: number;
};

/** A phone, and everything from 720 pixels on. walk.module.css knows the same two. */
export const COMPACT: Shape = { height: 106, faces: [19.5, 12.3, 9.4, 8.6], type: 3.2, touch: 11.3, waiting: 7.4, most: 17 };
export const WIDE: Shape = { height: 54, faces: [15, 8.6, 6, 4.9], type: 1.66, touch: 4.9, waiting: 4, most: 23 };

export type Place = {
  slug: string;
  /** How many relations away: 0 in the middle, up to 3. */
  step: number;
  x: number;
  y: number;
  size: number;
  /** From the middle of the face to where its name may begin: beyond the sun, or a second ring. */
  reach: number;
  /** The red sun stands behind it: whoever is in the middle, or in focus among all lives. */
  sun: boolean;
  /** Has a second ring, because devotees revere this life and the one in the middle as one. */
  ring: boolean;
  /** The lines of the name, for whoever carries one. */
  name?: string[];
  /** The name stands above the face, so that no line runs through it. */
  above: boolean;
  /** Where all lives are seen at once: the circle this face stands for. Its title takes the place of the name. */
  circle?: string;
  /** Does not belong to the circle in focus, but is connected with somebody who does. Waits at the edge of the stage. */
  outside?: boolean;
};

/** Everybody in their place, and how tall the stage is for them. */
export type Arranged = { places: Place[]; height: number };

export type Scene = {
  middle: string;
  ties: Ties;
  chart: Chart;
  nameOf: (slug: string) => string;
  /** In focus: these people, each of them with a name. Whoever else they are connected with waits at the edge. */
  circle?: string[];
  /** Whoever stood in the middle before stays in sight. Nobody else stands anywhere else because of it. */
  before?: string;
};

/** Where few people are, faces grow, but never more than this. */
export const GROWN = 1.3;
/** The name in the middle is larger than the others. */
export const LARGER = 1.45;
/** From there to the name, and from line to line, in parts of the type size. */
export const [TO_NAME, LINE] = [0.4, 1.2];
/** How wide the sun behind a face is, and a second ring around it, in parts of the face (light.module.css, sky.module.css). */
export const [SUN, RING] = [1.5, 1.18];
/** Every thread hangs a little: where the handle of its curve lies, in parts of its length. */
export const HANG = 0.07;

export const EDGE = 1.2;
/** What stays free along the edge of the stage: at the sides, and above and below. */
const edgesOf = ({ aside = [0, 0] }: Shape) => aside.map((free) => EDGE + free) as Point;
const GAP = 1.1;
/** Two names beside each other stand further apart than the words of one name do. In parts of the type size. */
const BESIDE = 0.4;
const UPHILL = -0.24;

/** A place, and how far face and name reach from the middle of the face. */
type Box = Place & { half: number; up: number; down: number; type: number };

/**
 * Everybody around the person in the middle, without two faces or names touching. A circle in focus keeps to itself: only
 * the relations inside of it say where its people stand, and the others come to the edge afterwards.
 */
export function arrange(scene: Scene, given: Shape): Arranged {
  const { circle, ties } = scene;
  const others = circle ? outsideOf(circle, scene) : [];
  const inside = circle && new Map(circle.map((slug) => [slug, new Map([...(ties.get(slug) ?? [])].filter(([other]) => circle.includes(other)))]));
  const shape = others.length ? withRoomFor(others.length, circle!.length, given) : given;
  const all = gathered(inside ? { ...scene, ties: inside } : scene, shape);
  const { boxes, height } = others.length ? withOthers(all, others, scene, shape) : all;
  // Whoever carries no name says it when somebody comes near, towards the middle of the stage.
  const places = boxes.map(({ slug, step, x, y, size, reach, sun, ring, name, above, outside }) => ({ slug, step, x: round(x), y: round(y), size: round(size), reach: round(reach), sun, ring, name, above: name ? above : y > height / 2, ...(outside && { outside }) }));
  return { places, height: round(height) };
}

type Gathered = { boxes: Box[]; height: number };

/** Whoever is in the middle, and everybody around them. The nearest and best connected come first. */
function gathered(scene: Scene, given: Shape): Gathered {
  const { middle, ties, circle, before } = scene;
  const steps = stepsFrom(ties, middle);
  // Nobody is missing in a circle, however long the way to them is there.
  for (const slug of circle ?? []) steps.set(slug, Math.min(3, steps.get(slug) ?? 2));
  const count = (slug: string) => ties.get(slug)?.size ?? 0;
  const most = Math.max(given.most, count(middle) + 1 + BEHIND, circle?.length ?? 0);
  const people = [...steps.keys()]
    .filter((slug) => steps.get(slug)! < 4)
    .toSorted((one, other) => steps.get(one)! - steps.get(other)! || count(other) - count(one) || (one < other ? -1 : 1))
    .slice(0, most);
  // Whoever is connected with the middle stands first. Where it is crowded, the others come into the places that are left.
  const isFirst = (slug: string) => circle || steps.get(slug)! < 2;
  const [first, others] = [people.filter(isFirst), people.filter((slug) => !isFirst(slug))];
  let shape = { ...given, height: heightFor([...first, ...others.slice(0, BEHIND)], steps, scene, given) };
  const seat = (standing = place(first, steps, scene, shape)) => seated(standing, others, steps, scene, shape);

  let boxes = place(people, steps, scene, shape);
  if (isCrowded(boxes, shape)) boxes = others.length ? seat() : seat(boxes);
  // Where all of them have long names, or hardly anybody behind them finds a place, that is still too low.
  const least = Math.min(SEEN, others.filter((slug) => steps.get(slug) === 2).length);
  const isTooLow = () => isCrowded(boxes, shape) || boxes.filter(({ step }) => step === 2).length < least;
  for (let tries = 0; isTooLow() && tries < 8; tries += 1) {
    shape = { ...shape, height: 1.08 * shape.height };
    boxes = seat();
  }
  // Whoever stood in the middle before stays in sight. If there is no place for them, the last one leaves.
  if (before && (steps.get(before) ?? 4) < 4 && boxes.every(({ slug }) => slug !== before)) {
    let found = placeBeside(before, boxes, steps, scene, shape);
    while (!found && boxes.at(-1)!.step > 1) {
      boxes = boxes.slice(0, -1);
      found = placeBeside(before, boxes, steps, scene, shape);
    }
    if (found) boxes = [...boxes, found.box];
  }
  return { boxes, height: shape.height };
}

/**
 * Everybody who does not belong to a circle, but is connected with somebody who does. Whoever is connected with most of its
 * people comes first. The last ones are those on the way somebody came, however far it led around the circle.
 */
function outsideOf(circle: string[], { ties, middle, before }: Scene): string[] {
  const friends = new Map<string, number>();
  for (const slug of circle) for (const other of ties.get(slug)?.keys() ?? []) if (!circle.includes(other)) friends.set(other, (friends.get(other) ?? 0) + 1);
  const others = [...friends.keys()].toSorted((one, other) => friends.get(other)! - friends.get(one)! || ties.get(other)!.size - ties.get(one)!.size || (one < other ? -1 : 1));
  const way = (before && wayBetween(ties, before, middle)) || [];
  return [...others, ...way.filter((slug) => !circle.includes(slug) && !friends.has(slug))];
}

/** A wide screen has room for them at its sides, less where many in the circle make it high. A tall one has it above and below, where the stage can grow. */
function withRoomFor(others: number, inside: number, given: Shape): Shape {
  const isWide = given.height < 100;
  const free = Math.max(given.waiting + GAP, others * (isWide ? 27 / Math.max(given.height, 1.6 * inside) : 0.8));
  return isWide ? { ...given, aside: [free, 0] } : { ...given, height: given.height + 2 * free, aside: [0, free] };
}

/**
 * They wait near the edge, each in the direction in which they lie in the chart from the people they are connected with.
 * Some are nearer to it than others, and they stand as far apart as there is room, so they never form a stiff row.
 */
function withOthers({ boxes, height }: Gathered, others: string[], scene: Scene, shape: Shape): Gathered {
  const { ties, chart } = scene;
  const half = shape.touch / 2;
  const box = { step: 3, sun: false, ring: false, above: false, outside: true, type: shape.type, half, up: half, down: half };
  const people = others.map((slug, index) => {
    const friends = boxes.filter((other) => ties.get(slug)!.has(other.slug));
    const size = shape.waiting * (1 + 0.1 * Math.min(2, Math.max(0, friends.length - 1)));
    // Those who are only on somebody's way know nobody inside.
    return { slug, size, target: towardsEdge(friends.length ? friends : boxes.slice(0, 1), chart[slug], chart, height), part: (index * 0.618) % 1 };
  });
  const places = placesAtEdge({ ...shape, height }).filter(({ x, y }) => boxes.every((other) => !touches({ ...box, slug: "", size: 0, reach: half, x, y }, other)));
  for (let apart = 1.8; apart > 1; apart *= 0.93) {
    let free = places;
    const waiting: Box[] = [];
    for (const { slug, size, target, part } of people) {
      const way = ({ x, y, aside, above }: (typeof places)[number]) => Math.hypot(x - target.x, y - target.y) + INWARDS * Math.min(Math.abs(aside - part), Math.abs(above - part));
      const best = free.reduce((one, other) => (one && way(one) <= way(other) ? one : other), free[0]);
      if (!best) break;
      waiting.push({ ...box, slug, size, reach: size / 2, x: best.x, y: best.y });
      free = free.filter(({ x, y }) => Math.hypot(x - best.x, y - best.y) > apart * shape.touch);
    }
    if (waiting.length === others.length) return { boxes: [...boxes, ...waiting], height };
  }
  // Somebody finds no place at all, so the stage grows, and with it the room above and below.
  const [aside, above] = shape.aside!;
  return withOthers({ boxes: boxes.map((other) => ({ ...other, y: other.y + STRIDE })), height: height + 2 * STRIDE }, others, scene, { ...shape, aside: [aside, above && above + STRIDE] });
}

/**
 * The places near the edge, and how deep each lies there, from 0 to 1. On two sides they are as deep as the room the circle
 * leaves free. On the other two they are close to the edge, if anybody leaves room there.
 */
function placesAtEdge({ height, touch, waiting, aside: free = [0, 0] }: Shape) {
  const [deepX, deepY] = free.map((room) => Math.max(CLOSE, room - waiting));
  const places: Array<{ x: number; y: number; aside: number; above: number }> = [];
  const first = EDGE + touch / 2;
  for (let x = first; x <= 100 - first; x += STRIDE) {
    for (let y = first; y <= height - first; y += STRIDE) {
      const [aside, above] = [(Math.min(x, 100 - x) - first) / deepX, (Math.min(y, height - y) - first) / deepY];
      if (aside <= 1 || above <= 1) places.push({ x, y, aside: aside <= 1 ? aside : Infinity, above: above <= 1 ? above : Infinity });
    }
  }
  return places;
}
/** What it is worth in steps along the edge to stand as deep as somebody would, and how near is close to it. */
const [INWARDS, CLOSE] = [40, 1.5];

/** Where a line meets the edge of the stage that leads from these people the way somebody lies from them in the chart. */
function towardsEdge(friends: Box[], [chartX, chartY]: Point, chart: Chart, height: number) {
  const mean = (of: (box: Box) => number) => friends.reduce((sum, box) => sum + of(box), 0) / friends.length;
  const [x, y] = [mean((box) => box.x), mean((box) => box.y)];
  const [dx, dy] = [chartX - mean((box) => chart[box.slug][0]), chartY - mean((box) => chart[box.slug][1])];
  const far = Math.min(dx ? ((dx > 0 ? 100 : 0) - x) / dx : Infinity, dy ? ((dy > 0 ? height : 0) - y) / dy : Infinity);
  return { x: x + dx * far, y: y + dy * far };
}

/** Tall enough for these people: their faces and names never fill more of the stage than they can without touching. */
function heightFor(who: string[], steps: Map<string, number>, scene: Scene, shape: Shape): number {
  const boxes = who.map((slug) => boxOf(slug, steps.get(slug)!, largerFor(who, steps), scene, shape));
  const room = boxes.reduce((sum, { half, up, down }) => sum + (2 * half + GAP) * (up + down + GAP), 0);
  const [aside, above] = shape.aside ?? [0, 0];
  return Math.max(shape.height, room / FULL / (100 - 2 * aside) + 2 * above);
}
/** Tried with every life in the library. Above it some no longer find a free place. */
const FULL = 0.72;

/**
 * Where it is too narrow to move everybody at once, one after the other looks for a free place: whoever touches somebody
 * near where they stand, and then those who are still waiting near the people they belong to.
 */
function seated(standing: Box[], waiting: string[], steps: Map<string, number>, scene: Scene, shape: Shape): Box[] {
  const { ties, nameOf } = scene;
  // Whoever needs the most room chooses first, and stays where they are if nobody else is there.
  const [middle, ...around] = standing;
  const room = ({ half, up, down }: Box) => half * (up + down);
  const all = [middle];
  for (const box of around.toSorted((one, other) => room(other) - room(one))) {
    if (all.some((other) => touches(box, other))) {
      // A name may also stand on the other side of the face, or in fewer or more lines.
      const others = waysToWrite(nameOf(box.slug)).filter((name) => name.length !== box.name!.length);
      const forms = [box.name!, ...others].flatMap((name) => [box.above, !box.above].map((above) => turned({ ...box, name, half: halfOf(box, name, shape) }, above, shape)));
      all.push(freePlace(forms, [box], all, scene, shape)?.box ?? box);
    } else all.push(box);
  }
  for (const slug of waiting) {
    const found = all.some((other) => ties.get(slug)!.has(other.slug)) ? placeBeside(slug, all, steps, scene, shape) : undefined;
    if (found && (all.length < standing.length + BEHIND || found.lack < CLEAR)) all.push(found.box);
  }
  return all;
}

/** A place for somebody without a name, near those they are connected with. */
function placeBeside(slug: string, all: Box[], steps: Map<string, number>, scene: Scene, shape: Shape) {
  const friends = all.filter((other) => scene.ties.get(slug)!.has(other.slug));
  return freePlace([boxOf(slug, steps.get(slug)!, 1, scene, shape)], friends.length ? friends : all.slice(0, 1), all, scene, shape);
}

/** The free place nearest to these people. No thread runs through a face or a name, unless the way would be much longer. */
function freePlace(forms: Box[], near: Box[], all: Box[], { ties, chart }: Scene, shape: Shape): { box: Box; lack: number } | undefined {
  const isTied = (one: Box, other: Box) => ties.get(one.slug)!.has(other.slug);
  // From left to right in the chart, as they are drawn.
  const thread = (one: Box, other: Box) => (chart[one.slug][0] < chart[other.slug][0] ? ([one, other] as const) : ([other, one] as const));
  const threads = all.flatMap((one, index) => all.slice(index + 1).flatMap((other) => (isTied(one, other) ? [thread(one, other)] : [])));
  let best: { box: Box; lack: number; cost: number } | undefined;
  for (const form of forms) {
    // One box moves through all places, and is copied only where it could stay.
    const box = { ...form };
    const everybody = [...all, box];
    const own = all.filter((other) => isTied(box, other)).map((other) => thread(box, other));
    for (const [x, y, way] of placesAround(near, form, shape, best?.cost)) {
      if (best && way >= best.cost) continue;
      box.x = x;
      box.y = y;
      if (all.some((other) => touches(box, other))) continue;
      let lack = 0;
      // This is tried thousands of times on a phone, so it ends as soon as somewhere else is better.
      const isWorse = (from: Box, to: Box, other: Box) => {
        lack += Math.abs(lackOf(from, to, other));
        return best !== undefined && way + THROUGH * lack >= best.cost;
      };
      if (threads.some(([from, to]) => isWorse(from, to, box))) continue;
      if (own.some(([from, to]) => everybody.some((other) => isWorse(from, to, other)))) continue;
      best = { box: { ...box }, lack, cost: way + THROUGH * lack };
    }
  }
  return best;
}

/**
 * The places on the stage with their way to these people, if it is shorter than that. The nearest come first: once somewhere
 * near is free, hardly anything further away has to be tried.
 */
function placesAround(near: Box[], { half, up, down }: Box, shape: Shape, least = Infinity) {
  const [edgeX, edgeY] = edgesOf(shape);
  const rings: Array<Array<[x: number, y: number, way: number]>> = [];
  for (let x = edgeX + half; x <= 100 - edgeX - half; x += STRIDE) {
    for (let y = edgeY + up; y <= shape.height - edgeY - down; y += STRIDE) {
      let way = 0;
      for (const other of near) way += Math.sqrt((x - other.x) ** 2 + (y - other.y) ** 2) / near.length;
      if (way < least) (rings[Math.floor(way)] ??= []).push([x, y, way]);
    }
  }
  return rings.flat();
}

/** However many stand around the middle, so many of those behind them come in. More only where their threads stay clear. */
const BEHIND = 4;
/** Fewer than this would look as if nobody led on. */
const SEEN = 3;
/** How finely a free place is looked for, what a thread through a name is worth in length, and how little of it is clear. */
const [STRIDE, THROUGH, CLEAR] = [1.5, 8, 0.5];

/** A face with its name, before it has a place. */
function boxOf(slug: string, step: number, larger: number, { middle, ties, nameOf, circle }: Scene, shape: Shape): Box {
  const isNamed = step < 2 || !!circle;
  const size = shape.faces[step] * (isNamed ? larger : 1);
  const name = isNamed ? linesOf(nameOf(slug)) : undefined;
  const type = shape.type * (step ? 1 : LARGER);
  const ring = step === 1 && ties.get(middle)!.get(slug)!.kind === "identification";
  const reach = (size / 2) * (step ? (ring ? RING : 1) : SUN);
  return turned({ slug, step, x: 0, y: 0, size, reach, sun: !step, ring, name, above: false, type, half: halfOf({ step, reach, type }, name, shape), up: 0, down: 0 }, false, shape);
}

/** How far a face or its name reaches to the sides. */
const halfOf = ({ step, reach, type }: Pick<Box, "step" | "reach" | "type">, name: string[] | undefined, { touch }: Shape) => Math.max(2 * reach, touch, ...(name ?? []).map((line) => lineWidth(line, !step) * type)) / 2;

function place(who: string[], steps: Map<string, number>, scene: Scene, shape: Shape): Box[] {
  const { middle, ties, chart } = scene;
  const from = who.map((slug) => stepsFrom(ties, slug));
  const distances = from.map((ways) => who.map((slug) => (ways.get(slug) ?? 2) ** 0.62));
  const distance = (one: number, other: number) => distances[one][other];
  // Directions come from the chart, distances from the steps. Then those who belong together find each other.
  const points = who.map((slug, index): Point => {
    if (!index) return [0, 0];
    const angle = Math.atan2(chart[slug][1] - chart[middle][1], chart[slug][0] - chart[middle][0]);
    return [distance(0, index) * Math.cos(angle), distance(0, index) * Math.sin(angle)];
  });
  settle(points, distance, (one, other) => (one && other ? 1 : 14), 90, 0);
  // As they are drawn, from left to right in the chart.
  const lines = who.flatMap((slug, one) => who.flatMap((next, other) => (chart[slug][0] < chart[next][0] && from[one].get(next) === 1 ? [[one, other] as const] : [])));
  besideName(points, who.map((slug) => steps.get(slug) === 1), lines);

  const boxes = who.map((slug) => boxOf(slug, steps.get(slug)!, largerFor(who, steps), scene, shape));

  const apart = boxes[0].reach + shape.faces[1] / 2 + 5;
  const [edgeX, edgeY] = edgesOf(shape);
  const draw = () => {
    const xs = fit(points.map(([x]) => x * apart), boxes.map(({ half }) => half), boxes.map(({ half }) => half), 100, edgeX);
    const ys = fit(points.map(([, y]) => y * apart), boxes.map(({ up }) => up), boxes.map(({ down }) => down), shape.height, edgeY);
    boxes.forEach((box, index) => Object.assign(box, { x: xs[index], y: ys[index] }));
  };
  draw();
  for (const [index, box] of boxes.entries()) {
    if (!index || !box.name) continue;
    // How far its own threads run through the name. The one to the middle counts most.
    const own = lines.filter((line) => line.includes(index));
    const lack = (above: boolean) => own.reduce((sum, line) => sum + Math.abs(lackOf(boxes[line[0]], boxes[line[1]], turned(box, above, shape))) * (line.includes(0) ? 100 : 1), 0);
    turned(box, lack(true) < lack(false), shape);
  }
  draw();
  makeRoom(boxes, lines, shape);
  return centred(boxes, shape);
}

/** The fewer they are, the larger everybody can be. Where many stand around the middle, they are a little smaller. */
const largerFor = (who: string[], steps: Map<string, number>) => Math.min(GROWN, Math.max(who.filter((slug) => steps.get(slug) === 1).length > 11 ? 0.9 : 1, 1.36 - 0.03 * who.length));

/** Puts the name of a face above or below it. */
function turned(box: Box, above: boolean, { touch }: Shape): Box {
  const face = Math.max(box.reach, touch / 2);
  const words = box.name ? box.reach + box.type * (TO_NAME + LINE * box.name.length) : face;
  return Object.assign(box, { above, up: above ? words : face, down: above ? face : words });
}

/**
 * The name in the middle stands below its face, so no thread should lead straight down. Everybody near moves a little to
 * the sides, and two who are connected to the same side, so that their thread does not run through the name either.
 */
function besideName(points: Point[], isNear: boolean[], lines: Lines) {
  const asides = points.map(([x, y]) => Math.atan2(x, y));
  for (const pair of lines) {
    const [low, high] = pair.toSorted((one, other) => Math.abs(asides[one]) - Math.abs(asides[other]));
    const isBelow = asides[low] * asides[high] < 0 && Math.abs(asides[low] - asides[high]) < Math.PI;
    if (isBelow && isNear[low] && isNear[high]) asides[low] = Math.sign(asides[high]) * 0.02;
  }
  points.forEach(([x, y], index) => {
    if (!isNear[index]) return;
    const angle = Math.sign(asides[index] || 1) * (NAME + Math.abs(asides[index]) * (1 - NAME / Math.PI));
    points[index] = [Math.hypot(x, y) * Math.sin(angle), Math.hypot(x, y) * Math.cos(angle)];
  });
}
const NAME = 0.5;

type Lines = Array<readonly [one: number, other: number]>;

export const round = (value: number) => Math.round(value * 100) / 100;
export const between = (least: number, value: number, most: number) => Math.max(least, Math.min(most, value));

export const widest = (lines: string[]) => Math.max(...lines.map((line) => lineWidth(line, false)));

/** A short name stands in one line, a long one in two or three. */
export const linesOf = (name: string) => waysToWrite(name).find((lines, index, { length }) => index === length - 1 || widest(lines) < [4.7, 9][index])!;

/** A name in one line, in two and in three. Initials and "Sri" stay with the name they belong to. */
function waysToWrite(name: string): string[][] {
  const words = name.match(/(?:(?:\S+\.|sri|of|and)\s+)*\S+/gi)!;
  const inLines = (rest: string[], count: number): string[][] => (count === 1 ? [[rest.join(" ")]] : rest.slice(count - 1).flatMap((_, index) => inLines(rest.slice(index + 1), count - 1).map((lines) => [rest.slice(0, index + 1).join(" "), ...lines])));
  return [1, 2, 3].slice(0, words.length).map((count) => inLines(words, count).reduce((one, other) => (widest(other) < widest(one) ? other : one)));
}

/** Draws one axis out over the stage. The middle moves a little towards the side where fewer people are. */
function fit(offsets: number[], low: number[], high: number[], length: number, edge: number): number[] {
  const reach = (side: number, box: number[]) => Math.max(...offsets.map((offset, index) => side * offset + box[index]));
  const [left, right] = [reach(-1, low), reach(1, high)];
  const middle = between(0.36 * length, edge + ((length - 2 * edge) * left) / (left + right), 0.64 * length);
  const stretch = (side: number, box: number[], room: number) => Math.min(1.7, ...offsets.flatMap((offset, index) => (side * offset > 1 ? (room - box[index]) / (side * offset) : [])));
  const [before, after] = [stretch(-1, low, middle - edge), stretch(1, high, length - edge - middle)];
  return offsets.map((offset) => middle + offset * (offset < 0 ? before : after));
}

/** Pushes faces and names apart until nothing touches, and lets every line pass beside the faces it does not belong to. */
function makeRoom(boxes: Box[], lines: Lines, shape: Shape) {
  const { height } = shape;
  const [edgeX, edgeY] = edgesOf(shape);
  const home = boxes.map(({ x, y }) => [x, y]);
  /** How far a box can still move to one side. */
  const room = ({ x, y, half, up, down }: Box, way: "x" | "y", side: number) => Math.max(0, way === "x" ? (side > 0 ? 100 - edgeX - half - x : x - edgeX - half) : side > 0 ? height - edgeY - down - y : y - edgeY - up);
  // Everybody is sorted by steps, so the one with the higher number is further away.
  const threads = lines.map((line) => ({ line, from: boxes[line[0]], to: boxes[line[1]], far: boxes[Math.max(...line)] }));
  const rounds = 260;
  for (let turn = 0; turn < rounds; turn += 1) {
    const warmth = Math.max(0, 1 - turn / (0.7 * rounds));
    let isMoving = warmth > 0;
    if (warmth) {
      boxes.forEach((box, index) => {
        if (!index) return;
        box.x += (home[index][0] - box.x) * 0.06 * warmth;
        box.y += (home[index][1] - box.y) * 0.06 * warmth;
      });
      for (const { line, from, to, far } of threads) {
        // Whoever is further away moves, too.
        boxes.forEach((box, index) => {
          if (box === far) return;
          const [awayX, awayY] = wayOut(from, to, box);
          if (!awayX && !awayY) return;
          if (index && !line.includes(index)) {
            box.x += awayX / 2;
            box.y += awayY / 2;
          }
          far.x -= awayX / 2;
          far.y -= awayY / 2;
        });
      }
    }
    boxes.forEach((one, index) => {
      for (const other of boxes.slice(index + 1)) {
        if (!areLevel(one, other, GAP)) continue;
        const [dx, dy, tightX, tightY] = overlap(one, other, GAP, Math.max(GAP, 1.3 * roomBeside(one, other)));
        if (tightX <= 0 || tightY <= 0) continue;
        isMoving = true;
        // Whoever stands in the middle stays there.
        const [mine, theirs] = index ? [0.5, 0.5] : [0, 1];
        // The shorter way, or the other one where the edge of the stage is in the way.
        const cost = (way: "x" | "y", lack: number, side: number) => lack + 9 * Math.max(0, lack - (index ? room(one, way, -side) : 0) - room(other, way, side));
        const axis = cost("x", tightX, Math.sign(dx) || 1) < cost("y", tightY, Math.sign(dy) || 1) ? "x" : "y";
        const by = axis === "x" ? (Math.sign(dx) || 1) * tightX : (Math.sign(dy) || 1) * tightY;
        one[axis] -= by * mine;
        other[axis] += by * theirs;
      }
    });
    boxes.forEach((box) => {
      box.x = between(edgeX + box.half, box.x, 100 - edgeX - box.half);
      box.y = between(edgeY + box.up, box.y, height - edgeY - box.down);
    });
    if (!isMoving) return;
  }
}

/** How far a face with its name has to go so that a thread passes beside it. */
function wayOut(from: Box, to: Box, box: Box): Point {
  const lack = lackOf(from, to, box);
  if (!lack) return NOWHERE;
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy) || 1;
  return [(-dy / length) * lack, (dx / length) * lack];
}
const NOWHERE: Point = [0, 0];

/**
 * How much it lacks for that: more than zero to one side of the thread, less than zero to the other. A thread that begins
 * there only avoids the name. This is asked up to two million times for one sky, so it makes nothing at all.
 */
function lackOf(from: Box, to: Box, box: Box): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  const alongX = dx / length;
  const alongY = dy / length;
  // The face is round, its name is a box above or below it.
  const face = box === from || box === to ? 0 : lackAt(from, alongX, alongY, length, box.x, box.y, box.reach);
  if (!box.name) return face;
  const reach = Math.abs(alongY) * box.half * 0.9 + (Math.abs(alongX) * wordsOf(box)) / 2;
  const name = lackAt(from, alongX, alongY, length, box.x, wordsAt(box), reach);
  return Math.abs(name) > Math.abs(face) ? name : face;
}

/** The same for one point that needs so much room around it. The thread hangs a little between its ends. */
function lackAt(from: Box, alongX: number, alongY: number, length: number, x: number, y: number, reach: number): number {
  const along = ((x - from.x) * alongX + (y - from.y) * alongY) / length;
  if (along < 0.05 || along > 0.95) return 0;
  const beside = (y - from.y) * alongX - (x - from.x) * alongY - 2 * along * (1 - along) * HANG * length;
  const lack = reach + GAP / 2 - Math.abs(beside);
  if (lack <= 0) return 0;
  return beside < 0 ? -lack : lack;
}

/** Few people do not fill the stage. They stand in its middle together. */
function centred(boxes: Box[], { height }: Shape): Box[] {
  const move = (least: number[], most: number[], length: number) => (length - Math.min(...least) - Math.max(...most)) / 2;
  const across = move(boxes.map(({ x, half }) => x - half), boxes.map(({ x, half }) => x + half), 100);
  const down = move(boxes.map((box) => box.y - box.up), boxes.map((box) => box.y + box.down), height);
  return boxes.map((box) => ({ ...box, x: box.x + across, y: box.y + down }));
}

/** The way from one box to another, and how much they lack to stand beside, and below each other. */
export function overlap(one: Sides, other: Sides, gap: number, across = gap) {
  const [dx, dy] = [other.x - one.x, other.y + (other.down - other.up) / 2 - one.y - (one.down - one.up) / 2];
  return [dx, dy, one.half + other.half + across - Math.abs(dx), (one.up + one.down + other.up + other.down) / 2 + gap - Math.abs(dy)];
}
type Sides = Pick<Box, "x" | "y" | "half" | "up" | "down">;

/** How high the words of a name are, and where their middle is. */
const wordsOf = ({ above, up, down, reach }: Box) => (above ? up : down) - reach;
const wordsAt = (box: Box) => box.y + (box.above ? -1 : 1) * (box.reach + wordsOf(box) / 2);

/** How much room there is between two of them from side to side, at least. Names at the same height need more. */
const roomBeside = (one: Box, other: Box) =>
  one.name && other.name && Math.abs(wordsAt(one) - wordsAt(other)) < (wordsOf(one) + wordsOf(other)) / 2 ? Math.max(GAP / 2, BESIDE * Math.min(one.type, other.type)) : GAP / 2;

/** The same as `overlap` measures. This is asked most often of all, so it makes nothing. */
const touches = (one: Box, other: Box) => areLevel(one, other, GAP / 2) && one.half + other.half + roomBeside(one, other) > Math.abs(other.x - one.x);

/** Two who would touch each other if they stood close enough from side to side. */
const areLevel = (one: Sides, other: Sides, gap: number) => (one.up + one.down + other.up + other.down) / 2 + gap > Math.abs(other.y + (other.down - other.up) / 2 - one.y - (one.down - one.up) / 2);

function isCrowded(boxes: Box[], { height }: Shape) {
  return boxes.some((one, index) => boxes.slice(index + 1).some((other) => touches(one, other))) || boxes.some(({ x, y, half, up, down }) => x < half || x > 100 - half || y < up || y > height - down);
}

/**
 * Whom an arrow key leads to: the nearest in that quarter of the sky. The ways ahead and aside are added up, because then
 * every step towards somebody brings them nearer, so no face is out of reach. Whoever stands exactly between two quarters
 * is above or below, not beside. Otherwise two of them could send somebody back and forth.
 */
export function nextIn(places: Place[], from: string, [dx, dy]: Point): string | undefined {
  const start = places.find(({ slug }) => slug === from)!;
  const others = places.map(({ slug, x, y }) => ({ slug, ahead: round((x - start.x) * dx + (y - start.y) * dy), aside: round(Math.abs((x - start.x) * dy - (y - start.y) * dx)) }));
  return others
    .filter(({ ahead, aside }) => ahead > 0 && (dx ? aside < ahead : aside <= ahead))
    .toSorted((one, other) => round(one.ahead + one.aside - other.ahead - other.aside) || one.ahead - other.ahead)[0]?.slug;
}

/** The fixed places of all lives: the more relations lie between two people, the further apart they are. */
export function chartOf(ties: Ties): Chart {
  const chart: Chart = {};
  const best = [...ties.keys()].toSorted((one, other) => ties.get(other)!.size - ties.get(one)!.size || (one < other ? -1 : 1));
  for (const heart of best) {
    if (chart[heart]) continue;
    const people = [...stepsFrom(ties, heart)];
    // Everybody begins on a ring around the best connected, beside those they belong to.
    const angles = new Map([[heart, 0]]);
    const spread = (slug: string, step: number, from: number, to: number) => {
      const next = people.filter(([other, further]) => further === step + 1 && ties.get(slug)!.has(other) && !angles.has(other)).map(([other]) => other);
      const part = (to - from) / next.length;
      next.forEach((other, index) => angles.set(other, from + part * (index + 0.5)));
      next.forEach((other, index) => spread(other, step + 1, from + part * index, from + part * (index + 1)));
    };
    spread(heart, 0, 0, 2 * Math.PI);
    const places = people.map(([slug, step]): Point => [step * Math.cos(angles.get(slug)!), step * Math.sin(angles.get(slug)!)]);
    const steps = people.map(([slug]) => stepsFrom(ties, slug));
    settle(places, (one, other) => steps[one].get(people[other][0])!, () => 1, 300);
    const lying = layDown(places);
    people.forEach(([slug], index) => (chart[slug] = lying[index].map(round) as Point));
  }
  return chart;
}

/**
 * Turns the points around the first one. They reach further to the sides than up and down, because a screen does, too.
 * The longest ways lead to the right, a little uphill, so that two people never stand in a stiff row.
 */
function layDown(points: Point[]): Point[] {
  const [x, y] = points[0];
  const moved = points.map(([otherX, otherY]): Point => [otherX - x, otherY - y]);
  const sum = (of: (point: Point) => number) => moved.reduce((total, point) => total + of(point), 0);
  const axis = Math.atan2(2 * sum(([dx, dy]) => dx * dy), sum(([dx, dy]) => dx * dx - dy * dy)) / 2;
  const turn = (all: Point[], angle: number) => all.map(([dx, dy]): Point => [dx * Math.cos(angle) - dy * Math.sin(angle), dx * Math.sin(angle) + dy * Math.cos(angle)]);
  const flat = turn(moved, -axis);
  const [right, down] = [0, 1].map((side) => (flat.reduce((total, point) => total + point[side] ** 3, 0) < -0.001 ? -1 : 1));
  return turn(flat.map(([dx, dy]) => [dx * right, dy * -down]), UPHILL);
}

/** Moves points until the distances between them are as close as possible to what they should be. */
function settle(points: Point[], distance: (one: number, other: number) => number, weight: (one: number, other: number) => number, rounds: number, fixed = -1) {
  for (let turn = 0; turn < rounds; turn += 1) {
    points.forEach(([x, y], one) => {
      if (one === fixed) return;
      let [sumX, sumY, sum] = [0, 0, 0];
      points.forEach(([otherX, otherY], other) => {
        if (one === other) return;
        const wanted = distance(one, other);
        const worth = weight(one, other) / wanted ** 2;
        const now = Math.sqrt((x - otherX) ** 2 + (y - otherY) ** 2) || 1;
        sumX += worth * (otherX + (wanted * (x - otherX)) / now);
        sumY += worth * (otherY + (wanted * (y - otherY)) / now);
        sum += worth;
      });
      points[one] = [sumX / sum, sumY / sum];
    });
  }
}
