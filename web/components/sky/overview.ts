/**
 * The sky as it opens: every life at once. For each circle one saint shows their face, below it the title of the circle,
 * and everybody else is a star near those they belong to. The chart of all lives says where, so whoever is connected lies
 * close together here, too.
 */
import { lineWidth } from "@/lib/design/names";
import type { Circle, Relation } from "@/lib/library/records";
import { between, EDGE, HANG, linesOf, LINE, overlap, round, SUN, TO_NAME, WIDE, widest, type Arranged, type Chart, type Place, type Point, type Scene, type Shape } from "./arrange";
import { stepsFrom, type Ties } from "./network";

/** Faces with the title of their circle, and a place for everybody who is only a star. */
export type Overview = Arranged & { stars: Record<string, Point> };

/** A circle that can be seen here has somebody whose face stands for it. */
export type Shown = Circle & { heart: string };
export const isShown = (circle: Circle): circle is Shown => Boolean(circle.heart);

/** How large a face without the sun is here, in parts of one that has it. Those few are as large as whoever stands beside a middle. */
const OTHER = 0.88;
/**
 * Whose face it is stands below the title, in smaller letters. A phone has only room for the title. On a small stage both
 * have the least size, so it always gets as much room as the title.
 */
export const WHOSE = 0.86;
/** Faces and titles never fill more of the stage than this. The rest belongs to the stars, and a phone can scroll to more of them. */
const [FULL, FULL_WIDE] = [0.54, 0.68];
/** The room around a face with its title, and the least between it and a star. */
const [CLEAR, HALO] = [2, 1.4];

type Box = Place & { half: number; up: number; down: number };

export function overview(circles: Shown[], { ties, chart, nameOf }: Pick<Scene, "ties" | "chart" | "nameOf">, shape: Shape): Overview {
  const { height: least, faces, type, touch } = shape;
  const isWide = shape === WIDE;
  const boxes = circles.map(({ slug, heart, title, major }): Box => {
    const size = faces[1] * (major ? 1 : OTHER);
    const name = linesOf(title);
    const whose = isWide && nameOf(heart) !== title ? nameOf(heart) : "";
    const words = type * (TO_NAME + LINE * (name.length + (whose ? 1 : 0)));
    const reach = (size / 2) * (major ? SUN : 1);
    return { slug: heart, circle: slug, step: major ? 1 : 2, x: 0, y: 0, size, reach, sun: Boolean(major), ring: false, name, above: false, half: Math.max(2 * reach, touch, widest(name) * type, lineWidth(whose, true) * type) / 2, up: reach, down: reach + words };
  });
  const height = Math.max(least, boxes.reduce((sum, { half, up, down }) => sum + (2 * half + CLEAR) * (up + down + CLEAR), 0) / (isWide ? FULL_WIDE : FULL) / 100);

  // The chart is wider than it is high. Where the stage is taller, it lies on its side.
  const lying = Object.fromEntries(Object.entries(chart).map(([slug, [x, y]]) => [slug, isWide ? [x, y] : [-y, x]])) as Chart;
  seat(boxes, lying, height);
  return { height: round(height), places: boxes.map(({ half: _half, up: _up, down: _down, ...place }) => ({ ...place, x: round(place.x), y: round(place.y) })), stars: scatter(boxes, ties, lying, height) };
}

/**
 * Those who are only stars, as dots in three sizes, and the threads between everybody. All of one kind are one line,
 * because hundreds of parts would be too much for a phone. The more threads lead to somebody, the larger is their star.
 */
export function linesIn({ places, stars }: Overview, relations: Relation[], who = Object.keys(stars)) {
  const faces = new Map(places.map(({ slug, x, y }): [string, Point] => [slug, [x, y]]));
  const threads = relations.filter(({ between: pair }) => pair.some((slug) => stars[slug])).map(({ between: pair }) => {
    const [from, to] = pair.map((slug) => stars[slug] ?? faces.get(slug)!).toSorted(([one], [other]) => one - other).map(([x, y]) => ({ x, y }));
    return curve(from, to);
  });
  const ways = new Map<string, number>();
  for (const slug of relations.flatMap(({ between: pair }) => pair)) ways.set(slug, (ways.get(slug) ?? 0) + 1);
  const dots = [[0, 1], [2, 3], [4, Infinity]].map(([least, most]) => who.filter((slug) => stars[slug] && between(least, ways.get(slug) ?? 0, most) === (ways.get(slug) ?? 0)).map((slug) => `M${stars[slug].join(" ")}h.01`).join(""));
  return { threads: threads.join(""), dots };
}

/** One thread that keeps still. It hangs a little, like all others. */
export const curve = ({ x, y }: Spot, { x: toX, y: toY }: Spot) => `M${x} ${y}Q${round((x + toX) / 2 - HANG * (toY - y))} ${round((y + toY) / 2 + HANG * (toX - x))} ${toX} ${toY}`;
type Spot = Pick<Place, "x" | "y">;

/** Everybody keeps the order they have in the chart, from left to right and from top to bottom, and makes room for the others. */
function seat(boxes: Box[], chart: Chart, height: number) {
  const part = (box: Box, axis: 0 | 1) => boxes.filter(({ slug }) => chart[slug][axis] < chart[box.slug][axis]).length / Math.max(1, boxes.length - 1);
  const keep = (box: Box) => Object.assign(box, { x: between(EDGE + box.half, box.x, 100 - EDGE - box.half), y: between(EDGE + box.up, box.y, height - EDGE - box.down) });
  for (const box of boxes) keep(Object.assign(box, { x: 100 * part(box, 0), y: height * part(box, 1) }));
  for (let turn = 0; turn < 400; turn += 1) {
    boxes.forEach((one, index) => {
      for (const other of boxes.slice(index + 1)) {
        const [dx, dy, tightX, tightY] = overlap(one, other, CLEAR);
        if (tightX <= 0 || tightY <= 0) continue;
        // Both ways at once, the shorter one more. So nobody ends up in a row with somebody else.
        const by = (tightX * tightY) / (tightX + tightY) ** 2 / 2;
        const [byX, byY] = [(Math.sign(dx) || 1) * tightY * by, (Math.sign(dy) || 1) * tightX * by];
        Object.assign(one, { x: one.x - byX, y: one.y - byY });
        Object.assign(other, { x: other.x + byX, y: other.y + byY });
      }
    });
    boxes.forEach(keep);
  }
}

/** Every thread pulls, and whoever is too near pushes. So the stars gather around those they belong to, and never stand in a row. */
function scatter(boxes: Box[], ties: Ties, chart: Chart, height: number): Record<string, Point> {
  const steps = boxes.map(({ slug }) => stepsFrom(ties, slug));
  const room = Math.sqrt((100 * height) / Object.keys(chart).length);
  const others = Object.keys(chart).filter((slug) => boxes.every((box) => box.slug !== slug));
  // They begin as they lie in the chart around the faces. Whoever is fewer steps away from a face counts more.
  const stars = new Map(others.map((slug): [string, Point] => {
    const worths = boxes.map((_, index) => ((steps[index].get(slug) ?? 9) + 0.2) ** -3);
    const sum = worths.reduce((one, other) => one + other);
    return [slug, [0, 1].map((axis) => boxes.reduce((total, box, index) => total + (worths[index] / sum) * ([box.x, box.y][axis] + 1.6 * room * (chart[slug][axis] - chart[box.slug][axis])), 0)) as Point];
  }));
  const faces = new Map(boxes.map((box) => [box.slug, box]));
  const points = [...stars.values()];
  const rounds = 220;
  for (let turn = 0; turn < rounds; turn += 1) {
    const warmth = 1 - turn / rounds;
    for (const [slug, star] of stars) {
      for (const next of ties.get(slug)!.keys()) {
        const face = faces.get(next);
        const [x, y] = face ? [face.x, face.y] : stars.get(next)!;
        const far = Math.hypot(x - star[0], y - star[1]) || 1;
        const pull = (0.09 * warmth * (far - (face ? face.reach + 0.9 * room : room))) / far;
        star[0] += (x - star[0]) * pull;
        star[1] += (y - star[1]) * pull;
      }
      for (const other of points) if (other !== star) push(star, other, 1.05 * room, 0.35);
      for (const box of boxes) {
        push(star, [box.x, box.y], box.reach + HALO, 1);
        // The title below a face is as wide as its box. A star leaves it on the nearest side.
        const [dx, low] = [star[0] - box.x, box.y + box.down + HALO - star[1]];
        const aside = box.half + HALO - Math.abs(dx);
        if (star[1] > box.y + box.reach && low > 0 && aside > 0) star[low < aside ? 1 : 0] += low < aside ? low : (Math.sign(dx) || 1) * aside;
      }
      // Near the edge of the stage they turn back, each at another distance.
      star[0] = within(star[0], 100);
      star[1] = within(star[1], height);
    }
  }
  // Between two faces that stand close together, some are still caught. They go to the nearest free place.
  const isFree = ([x, y]: Point) => between(EDGE, x, 100 - EDGE) === x && between(EDGE, y, height - EDGE) === y && boxes.every((box) => Math.hypot(x - box.x, y - box.y) > box.reach + 1 && (y < box.y + box.reach || y > box.y + box.down + 1 || Math.abs(x - box.x) > box.half + 1));
  for (const star of points) {
    const [x, y] = star;
    for (let step = 0; !isFree(star); step += 1) Object.assign(star, [x + 0.12 * step * Math.cos(step), y + 0.12 * step * Math.sin(step)]);
  }
  return Object.fromEntries([...stars].map(([slug, point]) => [slug, point.map(round) as Point]));
}

/** Moves a point away from another one, as long as it is nearer than that. */
function push(point: Point, from: Point, near: number, by: number) {
  const [dx, dy] = [point[0] - from[0], point[1] - from[1]];
  const far = Math.hypot(dx, dy) || 0.01;
  if (far >= near) return;
  point[0] += (dx / far) * (near - far) * by;
  point[1] += (dy / far) * (near - far) * by;
}

const within = (value: number, length: number) => between(EDGE, value + 0.3 * (Math.max(0, 5 - value) - Math.max(0, value - length + 5)), length - EDGE);
