import assert from "node:assert/strict";
import { test } from "node:test";
import { firstLines } from "./captions";

test("points, dashes and hashtags are left out, paragraphs stay", () => {
  assert.deepEqual(firstLines(".\n.\nHe lived by the river.\n\nHe sang.\n.\n.\n#Bhakti #HinduSaints"), ["He lived by the river.", "He sang."]);
});

test("what points to another post is left out", () => {
  assert.deepEqual(firstLines("She was his wife (check back tomorrow to learn more about him). She sang.\n\nStay tuned for some reels!"), ["She was his wife. She sang."]);
});

test("a note about the slides is left out, unless there is nothing else", () => {
  assert.deepEqual(firstLines("CORRECTION: Slide 6 says 1885.\n---\nSome say he was blind."), ["Some say he was blind."]);
  assert.deepEqual(firstLines("Correction: She was born in 1905."), ["Correction: She was born in 1905."]);
});

test("it stops after a sentence, and does not go on after leaving something out", () => {
  assert.deepEqual(firstLines("One two three. Four five six.\n\nSeven.", 20), ["One two three."]);
  assert.deepEqual(firstLines("A heading\n\nOne two three. Four five six. Seven eight nine.", 40), ["A heading", "One two three. Four five six."]);
});

test("a quotation is not cut", () => {
  assert.deepEqual(firstLines('He was asked:\n\nA boy said, "Swami! You never sleep. Why is that?" Nobody answered.', 60), ["He was asked:"]);
});
