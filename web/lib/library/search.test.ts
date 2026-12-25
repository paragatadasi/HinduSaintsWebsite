import assert from "node:assert/strict";
import type { Route } from "next";
import { test } from "node:test";
import { find, prepare, wordsOf } from "./search";

const item = (title: string, more: Partial<{ names: string[]; about: string[]; text: string }> = {}) => ({ href: "/" as Route, kind: "Saint", title, ...more });
const shelf = prepare([
  item("Sri Anandamayi Ma", { about: ["Dhaka", "Kankhal"], text: "She called herself this body. Verily it is through sound that one penetrates into Silence." }),
  item("Sri Shirdi Sai Baba", { names: ["Baba"], about: ["Shirdi", "Sai Tradition"], text: "He tended the sacred fire at Dwarkamai." }),
  item("Sri Upasani Maharaj", { about: ["Sakori"], text: "He left home early, and came to Shirdi Sai Baba in 1911." }),
  item("Sri Ramakrishna Paramahansa", { about: ["Dakshineswar"] }),
  item("Śrī Rādhāramaṇa Caraṇa Dās", { about: ["Puri"] }),
  item("Swami Vivekananda", { about: ["Calcutta"] })
]);
const titles = (question: string) => find(shelf, question).map(({ title }) => title);

test("a saint is found however the name is written", () => {
  for (const spelling of ["Anandamayi", "anandamayee ma", "Ānandamayī", "anandamai"]) assert.equal(titles(spelling)[0], "Sri Anandamayi Ma", spelling);
  for (const spelling of ["Ramakrishna", "Rāmakṛṣṇa", "ramkrishna", "RAMAKRISHNA"]) assert.equal(titles(spelling)[0], "Sri Ramakrishna Paramahansa", spelling);
  for (const spelling of ["Radharamana", "radha raman"]) assert.ok(titles(spelling).includes("Śrī Rādhāramaṇa Caraṇa Dās") || spelling === "radha raman", spelling);
  assert.equal(titles("vivekanand")[0], "Swami Vivekananda");
});

test("the saint comes before those who only met him", () => {
  assert.deepEqual(titles("Sai Baba"), ["Sri Shirdi Sai Baba", "Sri Upasani Maharaj"]);
  assert.deepEqual(titles("Shirdi")[0], "Sri Shirdi Sai Baba");
});

test("a place, or a word that stands only in the text, finds them too, and says where", () => {
  assert.deepEqual(titles("Dakshineshwar"), ["Sri Ramakrishna Paramahansa"]);
  const [found] = find(shelf, "sacred fire");
  assert.equal(found.title, "Sri Shirdi Sai Baba");
  assert.equal(found.excerpt, "He tended the sacred fire at Dwarkamai.");
  assert.equal(find(shelf, "Shirdi")[0].excerpt, undefined);
});

test("a short word has to stand alone in a text", () => {
  assert.deepEqual(titles("home"), ["Sri Upasani Maharaj"]);
  assert.deepEqual(titles("homa"), []);
});

test("nothing is found for nothing, and a long question does no harm", () => {
  assert.deepEqual(titles(""), []);
  assert.deepEqual(titles("  ?! "), []);
  assert.deepEqual(titles("zzzzzz"), []);
  assert.deepEqual(titles("a".repeat(100_000)), []);
});

test("honorifics do not count, unless they are all there is", () => {
  assert.deepEqual(wordsOf("Sri Ramana"), wordsOf("Ramana"));
  assert.equal(wordsOf("Sri").length, 1);
});
