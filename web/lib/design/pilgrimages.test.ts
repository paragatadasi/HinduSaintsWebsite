import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { getArt, getPilgrimages } from "@/lib/library";
import { placed, scenesOf, sunAt, sunOfGate, TALL, walkOf, walkView, WORDS, type Part } from "./pilgrimages";

const SLUGS = ["ashtavinayak", "twelve-forests"];
/** The stage of a walk in a phone, a short phone, one held sideways, a tablet held both ways, and laptops from small to large. */
const WINDOWS = [[360, 540], [390, 744], [430, 832], [844, 290], [834, 1012], [1024, 668], [1112, 754], [1280, 640], [1440, 820], [1920, 1000], [2560, 1360]];
const isTall = (width: number, height: number) => width / height <= 0.9;
/** On a tall page the words leave as much room for the first and the last picture as app/experiences/[slug]/words.ts allows at least. */
const views = WINDOWS.map(([width, height]) => {
  const view = walkView(width, height, isTall(width, height + 100));
  return { name: `${width} x ${height}`, view: view.tall ? { ...view, room: [view.unit * 100, view.unit * 65] as [number, number] } : view };
});

test("the stylesheet and the script mean the same window", () => {
  assert.ok(readFileSync("app/experiences/[slug]/walk.module.css", "utf8").includes(`@media ${TALL}`));
});

test("every stop of the content has its place, in the same order", async () => {
  for (const { slug, stops } of await getPilgrimages()) {
    assert.deepEqual(stops.filter(({ number }) => number).map((stop) => stop.slug), Object.keys(walkOf(slug).places));
    assert.equal(scenesOf(slug).length, stops.length + 1);
  }
});

test("everything that is drawn is there", async () => {
  for (const { layers, figure } of SLUGS.flatMap(scenesOf)) for (const src of [...layers.map((layer) => layer.src), ...(figure ? [figure.src] : [])]) {
    assert.ok(existsSync(`public${src}`), src);
    assert.ok((await getArt(src)).alt !== undefined, src);
  }
});

test("there is ground from side to side at every place, in every window", () => {
  for (const slug of SLUGS) scenesOf(slug).forEach(({ layers }, index, all) => {
    const part: Part = index === 0 ? "first" : index === all.length - 1 ? "last" : "place";
    for (const { name, view } of views) for (const layer of layers) {
      if (!layer.strip) continue;
      const { left, width, bottom } = placed(layer, view, part)!;
      // The torn ends are a little shorter than the drawing.
      assert.ok(left + 0.055 * width <= 0 && left + 0.945 * width >= view.width, `${layer.src} ends inside ${name}`);
      assert.ok(layer.far || bottom <= 0, `${layer.src} floats in ${name}`);
    }
  });
});

test("the great tree keeps clear of the words beside it", () => {
  const tree = scenesOf("ashtavinayak")[0].layers.find(({ src }) => src.includes("dawn-tree"))!;
  for (const { name, view } of views) for (const part of ["first", "last"] as const) {
    if (!view.tall) assert.ok(placed(tree, view, part)!.left >= WORDS * view.width - 1, `${part}, ${name}`);
  }
});

test("the sun stands in the window, wherever somebody is", () => {
  for (const slug of SLUGS) for (const { name, view } of views) {
    for (const [where, { x, y, size }] of Object.entries({ place: sunAt(slug, view, 1), first: sunOfGate(slug, view, "first", 1), last: sunOfGate(slug, view, "last", 1) })) {
      assert.ok(x - size / 2 > 0 && x + size / 2 < view.width && y - size / 2 > 0 && y + size / 2 < view.height, `${slug}, ${where}, ${name}: ${[x, y, size].map(Math.round)}`);
    }
  }
});

test("the words can be read on the sky they lie on", () => {
  const tokens = readFileSync("styles/tokens.css", "utf8");
  const inkOf = (ground: string, ink: string) => new RegExp(`data-ground="${ground}"\\] \\{[^}]*--${ink}: (#\\w{6})`).exec(tokens)![1];
  for (const { sky: [above, below], ground } of SLUGS.flatMap(scenesOf)) {
    // The text ends above the land, and the small line above it stands near the top.
    for (const [ink, deepest] of [["text", 1], ["accent", 0.25]] as const) for (const part of [0, deepest]) {
      const ratio = contrast(inkOf(ground, ink), blend(above, below, part));
      assert.ok(ratio >= 4.5, `${ink} of ${ground} on ${above}, ${part}: ${ratio.toFixed(2)}`);
    }
  }
});

/** The colour between two others as a browser mixes it, and how well one can be told from another (WCAG 2). */
const channels = (hex: string) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
const blend = (one: string, other: string, part: number) => `#${channels(one).map((value, axis) => Math.round(value + (channels(other)[axis] - value) * part).toString(16).padStart(2, "0")).join("")}`;
const luminance = (hex: string) => channels(hex).map((value) => value / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)).reduce((sum, value, axis) => sum + value * [0.2126, 0.7152, 0.0722][axis], 0);
function contrast(one: string, other: string) {
  const [light, dark] = [luminance(one), luminance(other)].toSorted((left, right) => right - left);
  return (light + 0.05) / (dark + 0.05);
}
