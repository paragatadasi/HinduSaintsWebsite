import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary } from "./build";
import { readShelves } from "./files";
import { moreLike } from "./order";
import type { Essay } from "./records";

const shelves = readShelves();
const textsOn = (drafts: boolean, given = shelves) => {
  const { stories, essays } = buildLibrary(drafts, given);
  return new Map<string, Essay>([...stories, ...essays]);
};
const [preview, live] = [textsOn(true), textsOn(false)];
const echoing = (text?: Essay) => text!.echoes.map(({ reading }) => reading.slug);
/** The same texts, with these echoes between them. */
const withEchoes = (...echoes: typeof shelves.editorial.echoes) => ({ ...shelves, editorial: { ...shelves.editorial, echoes } });
const [first, second, third] = [...live.keys()];

test("both of two texts that echo each other say so, in the same words", () => {
  for (const texts of [preview, live]) for (const text of texts.values()) for (const { reading, words } of text.echoes) {
    assert.equal(texts.get(reading.slug)!.echoes.find((echo) => echo.reading.slug === text.slug)?.words, words, `${text.slug} and ${reading.slug}`);
  }
});

test("an echo is only shown where both texts are", () => {
  const { editorial, ...others } = withEchoes({ status: "published", between: [first, third], echo: "One of us waits." }, { status: "published", between: [first, second], echo: "Both of us are there." });
  const given = { ...others, editorial: { ...editorial, stories: editorial.stories.map((story) => (story.slug === third ? { ...story, status: "draft" as const } : story)) } };
  assert.deepEqual(echoing(textsOn(true, given).get(first)), [third, second]);
  assert.deepEqual(echoing(textsOn(false, given).get(first)), [second]);
});

test("an echo that nobody has approved yet is on the preview, and the live stage has none of it", () => {
  const given = withEchoes({ status: "draft", between: [first, second], echo: "Nobody has read this." });
  for (const slug of [first, second]) {
    assert.deepEqual(textsOn(true, given).get(slug)!.echoes.map(({ words }) => words), ["Nobody has read this."]);
    assert.deepEqual(textsOn(false, given).get(slug)!.echoes, []);
  }
});

test("what an echo is about in full stays in its file", () => {
  const given = withEchoes({ status: "published", between: [first, second], echo: "Who waits here?", inFull: "Both of them wait until He comes." });
  for (const drafts of [true, false]) for (const slug of [first, second]) assert.deepEqual(textsOn(drafts, given).get(slug)!.echoes.map((echo) => Object.keys(echo).toSorted()), [["reading", "words"]]);
});

test("the two stories of Karmabai lead to each other before anything else", () => {
  assert.equal(echoing(preview.get("the-child-who-waited"))[0], "karmabais-khichari");
  assert.equal(echoing(preview.get("karmabais-khichari"))[0], "the-child-who-waited");
});

test("a text has three echoes at most, and none of them comes a second time below them", () => {
  for (const text of preview.values()) {
    assert.ok(text.echoes.length <= 3, text.slug);
    const row = moreLike(text, [...preview.values()], 40).map(({ slug }) => slug);
    assert.deepEqual(echoing(text).filter((slug) => row.includes(slug)), [], text.slug);
  }
});
