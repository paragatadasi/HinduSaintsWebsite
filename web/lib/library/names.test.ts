/** What the search in the header knows. It goes to every phone somebody searches with, so it names only what is published, and it is light. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { getNames, searchLibrary } from ".";
import { buildLibrary } from "./build";
import { readShelves } from "./files";
import { find, prepare } from "./search";

const [names, faces] = await Promise.all([getNames({ faces: false }), getNames({ faces: true })]);

test("the live stage names what it shows, and no draft", () => {
  const { lines } = buildLibrary(false), { editorial } = readShelves();
  assert.ok(names.length > 500);
  for (const { href } of names) assert.ok(lines.has(href) || href.startsWith("/experiences/"), href);
  const known = new Set(names.map(({ href }) => href as string));
  for (const [way, shelf] of [["stories", editorial.stories], ["journal", editorial.journal], ["collections", editorial.collections]] as const) {
    for (const { slug, status } of shelf) assert.equal(known.has(`/${way}/${slug}`), status === "published", slug);
  }
});

test("whom the header finds, the search page finds as well, and in the same order", async () => {
  const shelf = prepare(names);
  for (const question of ["shirdi", "sai baba", "ramkrishna", "Ānandamayī", "vraj", "guru dev"]) {
    const here = find(shelf, question, Infinity).map(({ href }) => href), there = (await searchLibrary(question)).map(({ href }) => href);
    assert.ok(here.length, question);
    // The page also knows the texts, so others may stand between them.
    assert.deepEqual(there.filter((href) => here.includes(href)), here, question);
    assert.equal(here[0], there[0], question);
  }
});

test("whoever saves data gets the names alone, and nobody gets a text", () => {
  assert.ok(faces.some(({ portrait }) => portrait) && faces.some(({ picture }) => picture));
  assert.ok(names.every((name) => !("ground" in name || "picture" in name || "portrait" in name)));
  const weight = (what: unknown) => gzipSync(JSON.stringify(what)).length / 1024;
  assert.ok(weight(names) < 30, `${weight(names)} KB`);
  assert.ok(weight(faces) < 50, `${weight(faces)} KB`);
  assert.ok(faces.every((name) => !("text" in name)));
});
