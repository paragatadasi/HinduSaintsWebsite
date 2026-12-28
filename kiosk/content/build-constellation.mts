/**
 * Writes the constellation into the entrance app: who is connected with whom, and where everybody stands.
 *
 *   npx tsx --tsconfig web/tsconfig.json kiosk/content/build-constellation.mts
 *
 * The website arranges its sky with components/sky, and so does this, on a stage of the screen's shape. It is done here
 * once, because it takes the tablet too long. Only published relations and circles come in, between saints that have a
 * page. Run it after build-pack.mts, which brings the list of those saints.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { arrange, chartOf, round, type Place, type Point, type Shape } from "../../web/components/sky/arrange";
import { among, tiesOf, wayBetween } from "../../web/components/sky/network";
import { overview } from "../../web/components/sky/overview";
import { labelOf, lineWidth } from "../../web/lib/design/names";
import type { Circle, Relation } from "../../web/lib/library/records";
import { namesInCms } from "./names";

const here = path.dirname(fileURLToPath(import.meta.url));
const editorial = path.join(here, "../../web/content/editorial");
const read = async (file: string) => JSON.parse(await readFile(file, "utf8"));

/** Parts of the screen's width. Above the words that tell of a thread, and where all lives are seen at once. */
const [HIGH, ALL_HIGH] = [83, 114];
/** Faces are stamps and stand upright, so these are their heights. Whoever is in the middle is a whole cover. */
const STAGE: Shape = { height: HIGH, faces: [22, 11.4, 7.6, 6], type: 2.5, touch: 7.4, waiting: 5.6, most: 17 };
const ALL: Shape = { height: ALL_HIGH, faces: [22, 11.4, 7.6, 6], type: 2.6, touch: 9, waiting: 5.6, most: 17 };
/** A circle needs this many saints with a page. */
const FEW = 4;
/** Half a small stamp and the air around it, across and down, and the free edge at the sides. */
const STAR = [2.2, 2.6];
const MARGIN = 5;

const { saints } = (await read(path.join(here, "../app/src/pack/assets/pack/content.json"))) as { saints: Array<{ id: string; name: string }> };
const names = new Map(saints.map(({ id, name }) => [id, name]));
const inCms = await namesInCms(path.join(here, "../../web"), [...names.keys()]);
for (const file of await readdir(path.join(editorial, "saints"))) {
  const short = /^shortName: *"?(.*?)"?$/m.exec(await readFile(path.join(editorial, "saints", file), "utf8"))?.[1];
  const id = inCms(file.slice(0, -3));
  if (short && names.has(id)) names.set(id, short);
}
const nameOf = (slug: string) => labelOf(names.get(slug)!);

const relations = ((await read(path.join(editorial, "relations.json"))) as Array<Relation & { status: string }>)
  .map((relation) => ({ ...relation, between: relation.between.map(inCms) as Relation["between"] }))
  .filter(({ status, between }) => status === "published" && between.every((slug) => names.has(slug)));
const ties = tiesOf(relations);
const chart = chartOf(ties);
const circles = ((await read(path.join(editorial, "circles.json"))) as Array<Circle & { status: string }>)
  .filter(({ status }) => status === "published")
  .map((circle) => ({ ...circle, heart: circle.heart && inCms(circle.heart), saints: circle.saints.map(inCms).filter((slug) => ties.has(slug)) }))
  .filter((circle) => circle.saints.length >= FEW)
  // As on the website, only a circle with a face of its own stands among all lives.
  .filter((circle): circle is typeof circle & { heart: string } => Boolean(circle.heart && circle.saints.includes(circle.heart)));

/**
 * The largest faces and names with which everybody fits. The middle is a cover with its name on it and needs none below.
 * A circle is a focus: its own saints stand around the middle, and whoever they are connected with waits at the edge.
 */
function placed(middle: string, circle?: string[]) {
  // The website's stage reaches from edge to edge, this one keeps a margin.
  const part = (100 - 2 * (MARGIN - 1)) / 100;
  const high = HIGH / part;
  for (let size = 1; ; size -= 0.04) {
    // Whoever waits at the edge is small already.
    const least = circle ? Math.max(0.8, size) : 1;
    const shape = { height: high, faces: STAGE.faces.map((face, step) => (face * (step ? Math.max(size, 0.56) : Math.max(size, circle ? 0.66 : 0.8))) / part), type: Math.max(2.05, STAGE.type * size) / part, touch: (STAGE.touch * least) / part, waiting: (STAGE.waiting * least) / part, most: STAGE.most };
    const { places, height } = arrange({ middle, ties, chart, circle, nameOf: (slug) => (slug === middle ? "." : nameOf(slug)) }, shape);
    if (height > high + 0.5 && size > 0.44) continue;
    if (height > high + 0.5) console.warn(`${middle}${circle ? ` among ${circle.length}` : ""} needs ${height}`);
    return { type: round(shape.type * part), places: places.map(({ slug, x, y, size, name, above, outside }) => [indexOf(slug), round(MARGIN - 1 + x * part), round((y + (high - height) / 2) * part), round(size * part), outside ? 2 : above ? 1 : 0, ...(slug === middle ? [] : (name ?? []))]) };
  }
}

/** Everybody is written once, and is a number everywhere else. */
const people = [...ties.keys()].sort();
const numbers = new Map(people.map((slug, index) => [slug, index]));
const indexOf = (slug: string) => numbers.get(slug)!;
/** Those somebody wrote about come first, as on the website, so both tell the same way where two are equally long. */
const told = relations.toSorted((one, other) => Number(!one.account) - Number(!other.account));

const all = overview(circles, { ties, chart, nameOf }, ALL);
if (all.height > ALL_HIGH) console.warn(`All lives need ${all.height}`);
// Titles keep the distance from the edge that all words here have.
for (const place of all.places) place.x = round(within(50 + (place.x - 50) * 0.92, halfOf(place)));
for (const star of Object.values(all.stars)) star[0] = 50 + (star[0] - 50) * 0.92;
clearTitles();
const sky = {
  who: people,
  threads: told.map(({ between, kind, account, brief }) => [...between.map(indexOf), kind, account ?? null, brief ?? null]),
  all: { faces: all.places.map(({ slug, circle, x, y, size, sun, name }) => [indexOf(slug), circle, x, y, size, sun ? 1 : 0, ...name!]), stars: Object.entries(all.stars).map(([slug, place]) => [indexOf(slug), ...place]), type: ALL.type },
  circles: circles.map(({ slug, title, note, heart, saints }) => ({ id: slug, title, note, heart: indexOf(heart), around: [heart, ...saints.filter((other) => other !== heart)].map((saint) => placed(saint, saints)) })),
  lives: people.map((slug) => placed(slug))
};
const text = JSON.stringify(sky);
await writeFile(path.join(here, "../app/src/main/assets/constellation.json"), `${text}\n`);
console.log(`${ties.size} lives, ${relations.length} threads (${relations.filter(({ account }) => account).length} told), ${circles.length} circles, ${Math.round(text.length / 1024)} KB. Among circles: ${circles.map(({ title, saints }) => `${title} ${saints.length}/${among(relations, saints).length}`).join(", ")}`);

/** How far a face with its title reaches to the sides, and how to keep that on the stage. */
function halfOf({ size, name }: Pick<Place, "size" | "name">) {
  return Math.max(size * 0.4, ...name!.map((line) => (lineWidth(line, false) * ALL.type) / 2));
}
function within(x: number, half: number) {
  return Math.max(MARGIN + half, Math.min(100 - MARGIN - half, x));
}

/** On the website the others are dots. Here they are small stamps, which need more room beside a title and each other. */
function clearTitles() {
  const boxes = all.places.map((place) => {
    const [top, low] = [place.y - place.size / 2, place.y + place.size / 2 + ALL.type * (0.3 + 1.15 * place.name!.length)];
    return { x: place.x, y: (top + low) / 2, halfX: halfOf(place) + STAR[0], halfY: (low - top) / 2 + STAR[1] };
  });
  const stars = Object.values(all.stars);
  const keep = (star: Point) => {
    star[0] = within(star[0], STAR[0]);
    star[1] = Math.max(STAR[1], Math.min(ALL_HIGH - STAR[1], star[1]));
  };
  /** The shorter way out of a box, if it is in one. */
  const lack = ([x, y]: Point, box: { x: number; y: number; halfX: number; halfY: number }): Point | undefined => {
    const [dx, dy] = [x - box.x, y - box.y];
    const [lackX, lackY] = [box.halfX - Math.abs(dx), box.halfY - Math.abs(dy)];
    if (lackX <= 0.01 || lackY <= 0.01) return undefined;
    return lackX < lackY ? [(Math.sign(dx) || 1) * lackX, 0] : [0, (Math.sign(dy) || 1) * lackY];
  };
  const around = ([x, y]: Point) => ({ x, y, halfX: 2 * STAR[0], halfY: 2 * STAR[1] });
  for (let turn = 0; turn < 300; turn += 1) {
    for (const star of stars) {
      for (const other of stars) {
        const way = star !== other && lack(star, around(other));
        if (way) [star[0], star[1]] = [star[0] + way[0] / 2, star[1] + way[1] / 2];
      }
      for (const box of boxes) {
        const way = lack(star, box);
        if (way) [star[0], star[1]] = [star[0] + way[0], star[1] + way[1]];
      }
      keep(star);
    }
  }
  // Whoever is still caught between two of them goes to the nearest free place.
  const isFree = (star: Point, place: Point) => boxes.every((box) => !lack(place, box)) && stars.every((other) => other === star || !lack(place, around(other)));
  for (const star of stars) {
    if (isFree(star, star)) continue;
    let nearest: { place: Point; far: number } | undefined;
    for (let x = MARGIN + STAR[0]; x <= 100 - MARGIN - STAR[0]; x += 0.5) {
      for (let y = STAR[1]; y <= ALL_HIGH - STAR[1]; y += 0.5) {
        const far = Math.hypot(x - star[0], y - star[1]);
        if (far < (nearest?.far ?? Infinity) && isFree(star, [x, y])) nearest = { place: [x, y], far };
      }
    }
    if (!nearest) throw new Error("There is no room for all lives");
    [star[0], star[1]] = nearest.place;
  }
  for (const star of stars) [star[0], star[1]] = star.map(round);
}
