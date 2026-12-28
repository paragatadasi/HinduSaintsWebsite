import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary, profileOf } from "@/lib/library/build";
import { readShelves } from "@/lib/library/files";
import { flowersFor, LEAVES, PLACES } from "./pond";
import { HOURS, lookAt, placeOf, voiceOf, type Passage } from "./sitting";

const { art } = readShelves();
const library = buildLibrary(true);
const PAINTED = ["sri-shirdi-sai-baba", "sri-paramahansa-ramakrishna-2", "sri-anandamoyi-ma", "sri-sitaramdas-omkarnath", "sri-ramana-maharishi", "sri-swami-vivekananda", "sri-sarada-devi", "sri-lahiri-mahasaya", "sri-meher-baba", "sri-neem-karoli-baba"];
const isWithin = (value: number) => value > 0 && value < 100;

test("a painted place has its three hours, and everything in it lies in the painting", () => {
  for (const slug of PAINTED) {
    const { paintings, lamp, figure, passages } = placeOf(slug)!;
    assert.equal(paintings.length, HOURS.length);
    for (const painting of paintings) assert.ok(art[painting].alt, painting);
    assert.ok([lamp.x, lamp.y, figure.x, figure.y, figure.x + figure.width, figure.y + figure.height].every(isWithin), slug);
    assert.ok(passages.every(({ x, y }) => isWithin(x) && isWithin(y)), slug);
  }
  assert.equal(placeOf("sri-paramahamsa-yogananda"), undefined);
});

test("whatever is told in a painting leads on to a page of this site, and never to one of our posts", () => {
  const pages = ({ link, from = link.href }: Passage) => [link.href, from].map((href) => href.split("#")[0]);
  for (const passage of PAINTED.flatMap((slug) => placeOf(slug)!.passages)) {
    for (const page of pages(passage)) assert.ok(library.lines.has(page), `${passage.title} names ${page}`);
    const [, slug, chapter] = passage.link.href.match(/^\/saints\/(.+)#(.+)$/) ?? [];
    if (chapter) assert.ok(profileOf(library, slug)!.life!.chapters.some(({ id }) => id === chapter), `${passage.title} names the chapter ${chapter}`);
  }
});

test("a face comes to the middle, a large one further down, and nobody loses the top of the head", () => {
  // Wider than its place, the face at the left: the picture moves to the right as far as it can.
  assert.equal(lookAt({ width: 1600, height: 1000, face: [0.2, 0.3, 0.1, 0.1] }).x, 0);
  assert.equal(lookAt({ width: 1600, height: 1000, face: [0.5, 0.3, 0.1, 0.1] }).x, 50);
  for (const { slug } of library.saints.values()) {
    const portrait = profileOf(library, slug)?.portrait;
    if (!portrait?.face) continue;
    const [, y, , size] = portrait.face;
    const higher = Math.max(1.15 / (portrait.width / portrait.height), 1);
    const top = (y - 0.95 * size) * higher - ((higher - 1) * lookAt(portrait).y) / 100;
    assert.ok(y - 0.95 * size < 0 || top > -0.1, `${slug} is cut at ${top.toFixed(2)}`);
  }
});

test("few words are large, and many are small", () => {
  assert.deepEqual(["Be still.", "I am with you wherever you are, always.", "x".repeat(80), "x".repeat(140), "One\ntwo"].map(voiceOf), ["type-hero", "type-title", "type-chapter", "type-heading", "type-heading"]);
});

test("more people than places take turns on the pond, and everybody has one lotus", () => {
  const watersFor = (count: number) => flowersFor(Array.from({ length: count }, (_, at) => ({ slug: `${at}` })));
  assert.deepEqual([0, 10, 16, 17, 25, 33].map((count) => watersFor(count).map((water) => water.length)), [[], [10], [16], [9, 8], [13, 12], [11, 11, 11]]);
  for (const water of [10, 16, 25, 40].flatMap((count) => {
    const waters = watersFor(count);
    assert.equal(new Set(waters.flat().map(({ slug }) => slug)).size, count);
    return waters;
  })) {
    assert.equal(new Set(water.map(({ wide }) => wide.join())).size, water.length, "nobody lies on the place of somebody else");
    const looks = water.map(({ hue, form, leaf }) => [hue, form, leaf].join());
    assert.ok(looks.every((look, at) => look !== looks[at + 1]), "no two neighbours are alike");
  }
});

test("a finger finds every lotus, and never two of them", () => {
  // The water of a phone, in points: 90 % of 390 across, 54 % of 744 down. A lotus can be touched on a circle of 44.
  const [across, down] = [390 * 0.9, 744 * 0.54];
  for (const [at, { tall }] of PLACES.entries()) for (const [next, other] of PLACES.entries()) {
    const far = Math.hypot(((tall[0] - other.tall[0]) * across) / 100, ((tall[1] - other.tall[1]) * down) / 100);
    assert.ok(at === next || far > 44, `the places ${at} and ${next} are ${far.toFixed(0)} apart`);
  }
  assert.ok(LEAVES.every(({ leaf }) => leaf >= 0 && leaf < 6));
});
