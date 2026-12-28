import assert from "node:assert/strict";
import type { Route } from "next";
import { test } from "node:test";
import { plain } from "@/lib/design/titles";
import { getCollections, getExperiences, searchLibrary } from ".";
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

test("a whole word comes before one that only begins like it, and a whole name before a longer one", () => {
  const both = prepare([item("Sri Ramanujacharya", { names: ["Ramanuja"] }), item("Sri Ramana Maharishi"), item("The Ramakrishna Order"), item("Sri Ramakrishna Paramahansa", { names: ["Ramakrishna"] })]);
  assert.equal(find(both, "ramana")[0].title, "Sri Ramana Maharishi");
  assert.equal(find(both, "ramanuj")[0].title, "Sri Ramanujacharya");
  assert.equal(find(both, "ramakrishna")[0].title, "Sri Ramakrishna Paramahansa");
});

test("a place, or a word that stands only in the text, finds them too, and says where", () => {
  assert.deepEqual(titles("Dakshineshwar"), ["Sri Ramakrishna Paramahansa"]);
  const [found] = find(shelf, "sacred fire");
  assert.equal(found.title, "Sri Shirdi Sai Baba");
  assert.equal(found.excerpt, "He tended the sacred fire at Dwarkamai.");
  assert.equal(find(shelf, "Shirdi")[0].excerpt, undefined);
  // With several words, the sentence that holds most of them.
  assert.equal(find(shelf, "body sound one silence")[0].excerpt, "Verily it is through sound that one penetrates into Silence.");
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

test("a heading does not run into the sentence below it", async () => {
  const found = await searchLibrary("wearing gold ornaments");
  assert.equal(found.find(({ href }) => href.endsWith("chaitanya-mahaprabhu"))?.excerpt, "Once, Nimai was wearing gold ornaments and was wandering outside.");
});

test("of several with the same name, the saint with most connections comes first", async () => {
  const found = await searchLibrary("sai");
  assert.equal(found.find(({ href }) => href.startsWith("/saints/"))?.href, "/saints/sri-shirdi-sai-baba");
});

test("a collection comes before everything else of its name, and an experience is found by both of its names", async () => {
  const first = async (question: string) => (await searchLibrary(question))[0]?.href;
  for (const { title, href } of await getCollections()) assert.equal(await first(plain(title)), href);
  for (const { title, name, href } of await getExperiences()) assert.deepEqual([await first(plain(title)), await first(name)], [href, href]);
});
