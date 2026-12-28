import assert from "node:assert/strict";
import { test } from "node:test";
import { captionOf, firstLines } from "./captions";
import { readShelves } from "./library/files";

const told = (caption: string) => captionOf(caption).told;

test("points, dashes and hashtags are left out, paragraphs stay", () => {
  assert.deepEqual(told(".\n.\nHe lived by the river.\n\nHe sang.\n.\n.\n#Bhakti #HinduSaints"), ["He lived by the river.", "He sang."]);
  assert.deepEqual(told("He sang.#Bhakti##HinduSaints\n\nHashtags:\n:#Saints\n#One#Two three\n\nedited by Somebody"), ["He sang."]);
  assert.deepEqual(told("He gave three things ✨\n• faith\n• patience 🙏"), ["He gave three things\n• faith\n• patience"]);
});

test("what leads to another post, or to somebody on Instagram, is left out", () => {
  assert.deepEqual(told("She was his wife (check back tomorrow to learn more about him). She sang.\n\nStay tuned for some reels!"), ["She was his wife. She sang."]);
  assert.deepEqual(told("Read their book. Check out yesterday's post for more on her guru. She is loved.\n\nIf you knew her, tell us in the comments!"), ["Read their book. She is loved."]);
  assert.deepEqual(told("Her successor (@somebody) sings, too. He taught at a post in Pabna."), ["Her successor sings, too. He taught at a post in Pabna."]);
  assert.deepEqual(told("By singing, @paramahamsa_vishwananda spreads their message."), ["By singing, Paramahamsa Vishwananda spreads their message."]);
});

test("a correction stands by itself, unless there is nothing else", () => {
  assert.deepEqual(captionOf("CORRECTION: Slide 6 says 1885.\n---\nSome say he was blind."), { told: ["Some say he was blind."], notes: ["Correction: Slide 6 says 1885."] });
  assert.deepEqual(captionOf("Correction: She was born in 1905."), { told: ["Correction: She was born in 1905."], notes: [] });
});

test("quotation marks are those of a book", () => {
  assert.deepEqual(told("He said, \"Don't fear.\" People called him „the silent one“. (\"Who am I?\") 'Yes,' she said.."), ["He said, “Don’t fear.” People called him “the silent one”. (“Who am I?”) ‘Yes,’ she said."]);
});

test("no caption of the archive sends anybody to Instagram", () => {
  for (const { id, caption } of readShelves().archive.posts.filter(({ saints }) => saints.length)) {
    const made = captionOf(caption);
    assert.ok(made.told.length, id);
    assert.doesNotMatch([...made.told, ...made.notes].join("\n"), /[#@"']|\b(?:yesterday|tomorrow|stay tuned|check (?:out|back)|comments|hashtags|edited by)\b/i, id);
  }
});

test("the first lines stop after a sentence, and nothing is left out between them", () => {
  assert.deepEqual(firstLines(["One two three. Four five six.", "Seven."], 20), ["One two three."]);
  assert.deepEqual(firstLines(["A heading", "One two three. Four five six. Seven eight nine."], 40), ["A heading", "One two three. Four five six."]);
});

test("a quotation is not cut", () => {
  assert.deepEqual(firstLines(["He was asked:", "A boy said, “Swami! You never sleep. Why is that?” Nobody answered."], 60), ["He was asked:"]);
});
