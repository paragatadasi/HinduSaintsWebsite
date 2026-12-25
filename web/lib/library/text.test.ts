import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, firstWords, minutesFor, plainText, sentences } from "./text";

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
});

test("reading takes at least a minute, and a film has a clock", () => {
  assert.equal(minutesFor("Short."), 1);
  assert.equal(minutesFor("word ".repeat(570)), 3);
  assert.equal(clock(66), "1:06");
});
