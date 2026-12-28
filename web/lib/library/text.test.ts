import assert from "node:assert/strict";
import { test } from "node:test";
import { chaptersOf } from "@/lib/design/anchors";
import { clock, firstWords, leadOf, minutesFor, plainText, portraitsIn, sentences, withNotes } from "./text";

test("sentences are never cut in the middle, and an initial does not end one", () => {
  assert.equal(sentences("He came in 1858. He stayed for sixty years.", 20), "He came in 1858.");
  assert.equal(sentences("He came in 1858. He stayed.", 60), "He came in 1858. He stayed.");
  const long = `A. C. Bhaktivedanta Swami, born c. 1896, ${"taught ".repeat(40)}everywhere.`;
  assert.equal(sentences(`${long} Then more.`, 100), long);
  assert.equal(sentences("No full stop at all", 5), "No full stop at all");
});

test("a text without its marks", () => {
  assert.equal(plainText("## Under the *neem* tree\n\n![](/art/a.webp)\n\nHe met [Shama](/saints/shama) there.\\\n> Be still."), "Under the neem tree He met Shama there. Be still.");
  assert.equal(firstWords("*Baba* came. He sat."), "Baba came. He sat.");
  assert.equal(leadOf({ opening: "Baba came. He sat.", text: { markdown: "*Baba* came. He sat. Nobody spoke." } }), undefined);
  assert.equal(leadOf({ opening: "Nobody spoke.", text: { markdown: "*Baba* came." } }), "Nobody spoke.");
});

test("a text says whose portraits stand in it, and may choose the picture", () => {
  const text = "![Baba](saint:sri-baba)\n\nHe met [Shama](/saints/shama).\n\n![Shama at rest](saint:shama \"/art/portraits/shama-resting.webp\")\n\n![](/art/a.webp)";
  assert.deepEqual(portraitsIn(text), [{ slug: "sri-baba", picture: undefined }, { slug: "shama", picture: "/art/portraits/shama-resting.webp" }]);
  assert.equal(plainText(text), "He met Shama.");
});

test("reading takes at least a minute, and a film has a clock", () => {
  assert.equal(minutesFor("Short."), 1);
  assert.equal(minutesFor("word ".repeat(570)), 3);
  assert.equal(clock(66), "1:06");
});

test("notes leave the text, and their marks lead to them", () => {
  const { markdown, notes } = withNotes("Born in 1893¹ he drew 10² lines.\n\n## The river\n\n> “Be still.”²\n\n## Notes\n\n1. Another source gives 1895.\n2. Told by \\[his\\] sister.\n");
  assert.equal(markdown, "Born in 1893[¹](#note-1) he drew 10² lines.\n\n## The river\n\n> “Be still.”[²](#note-2)");
  assert.deepEqual(notes, ["Another source gives 1895.", "Told by [his] sister."]);
  assert.equal(plainText(markdown), "Born in 1893 he drew 10² lines. The river “Be still.”");
});

test("a mark in a heading is no part of the chapter's name", () => {
  const { markdown } = withNotes("## The goldsmith¹\n\nHe lived in Pandharpur.\n\n## Notes\n\n1. Or a jeweller.");
  assert.deepEqual(chaptersOf(markdown), [{ id: "the-goldsmith", title: "The goldsmith" }]);
});

test("a chapter that is only called Notes stays in the text", () => {
  const letters = "He wrote 10¹ letters.\n\n## Notes\n\nHis notes are lost.";
  assert.deepEqual(withNotes(letters), { markdown: letters, notes: [] });
});
