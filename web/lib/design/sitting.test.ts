import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary, profileOf } from "@/lib/library/build";
import { readShelves } from "@/lib/library/files";
import { FLOWERS, LEAVES } from "./pond";
import { HOURS, lookAt, photographOf, placeOf, voiceOf, voiceOfName, widthOfSmall, type Passage } from "./sitting";

const { art } = readShelves();
const library = buildLibrary(true);
const PAINTED = ["sri-shirdi-sai-baba", "sri-paramahansa-ramakrishna-2", "sri-anandamoyi-ma", "sri-sitaramdas-omkarnath"];
const isWithin = (value: number) => value > 0 && value < 100;

test("a painted place has its three hours, and everything in it lies in the painting", () => {
  for (const slug of PAINTED) {
    const { paintings, lamp, figure, passages } = placeOf(slug)!;
    assert.equal(paintings.length, HOURS.length);
    for (const painting of paintings) assert.ok(art[painting].alt, painting);
    assert.ok([lamp.x, lamp.y, figure.x, figure.y, figure.x + figure.width, figure.y + figure.height].every(isWithin), slug);
    assert.ok(passages.every(({ x, y }) => isWithin(x) && isWithin(y)), slug);
  }
  assert.equal(placeOf("sri-meher-baba"), undefined);
});

test("whatever is told in a painting leads on to a page of this site, or to where it was published", () => {
  const pages = ({ link, from }: Passage) => [link.href, from].flatMap((href) => (href?.startsWith("/") ? [href.split("#")[0]] : []));
  for (const passage of PAINTED.flatMap((slug) => placeOf(slug)!.passages)) {
    for (const page of pages(passage)) assert.ok(library.lines.has(page), `${passage.title} names ${page}`);
    const [, slug, chapter] = passage.link.href.match(/^\/saints\/(.+)#(.+)$/) ?? [];
    if (chapter) assert.ok(profileOf(library, slug)!.life!.chapters.some(({ id }) => id === chapter), `${passage.title} names the chapter ${chapter}`);
    assert.match(passage.link.href, /^(\/|https:\/\/www\.instagram\.com\/)/);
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

test("only a very small file is shown as a print", () => {
  assert.equal(widthOfSmall({ width: 800, height: 1000 }), undefined);
  assert.ok(widthOfSmall({ width: 104, height: 103 })! < 300);
});

test("few words are large, many are small, and a long name fits beside its photograph", () => {
  assert.deepEqual(["Be still.", "I am with you wherever you are, always.", "x".repeat(80), "x".repeat(140), "One\ntwo"].map(voiceOf), ["type-hero", "type-title", "type-chapter", "type-heading", "type-heading"]);
  assert.equal(voiceOfName("Narada Muni"), "type-display");
  assert.notEqual(voiceOfName("Sri Muthuramalingam Swami"), "type-display");
});

test("everybody on the pond has a photograph, and words with a source", () => {
  assert.equal(new Set(FLOWERS.map(({ slug }) => slug)).size, FLOWERS.length);
  for (const { slug } of FLOWERS) {
    const saint = profileOf(library, slug)!;
    assert.ok(photographOf(slug) ? art[photographOf(slug)] : saint.portrait, slug);
    assert.ok(saint.words.length && saint.words.every(({ source }) => source.title), slug);
  }
});

test("a finger finds every lotus, and never two of them", () => {
  // The water of a phone, in points: 90 % of 390 across, 54 % of 744 down. A lotus can be touched on a circle of 44.
  const [across, down] = [390 * 0.9, 744 * 0.54];
  for (const [at, { tall, slug }] of FLOWERS.entries()) for (const other of FLOWERS.slice(at + 1)) {
    const far = Math.hypot(((tall[0] - other.tall[0]) * across) / 100, ((tall[1] - other.tall[1]) * down) / 100);
    assert.ok(far > 44, `${slug} and ${other.slug} are ${far.toFixed(0)} apart`);
  }
  assert.ok(LEAVES.every(({ leaf }) => leaf >= 0 && leaf < 6));
});
