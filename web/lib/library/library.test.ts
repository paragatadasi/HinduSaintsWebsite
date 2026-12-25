/** Reads the real content, because the promise is about that: what an editor has not published never leaves the preview. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary, profileOf } from "./build";
import { readShelves } from "./files";

const { archive, editorial } = readShelves();
const live = buildLibrary(false);
const isPublic = ({ status }: { status: string }) => status === "published";

test("the live stage holds what is published, and nothing else", () => {
  assert.deepEqual([...live.saints.keys()].toSorted(), [...new Set([...archive.saints, ...editorial.saints.filter(isPublic)].map(({ slug }) => slug))].toSorted());
  assert.equal(live.stories.size, editorial.stories.filter(isPublic).length);
  assert.equal(live.essays.size, editorial.journal.filter(isPublic).length);
  assert.equal(live.collections.size, editorial.collections.filter(isPublic).length);
  assert.equal(live.pilgrimages.size, editorial.pilgrimages.filter(isPublic).length);
  assert.ok([live.saints, live.places, live.traditions, live.stories, live.essays, live.collections, live.pilgrimages].every((shelf) => [...shelf.values()].every(({ draft }) => !draft)));
});

test("not one word of a draft is on the live stage", () => {
  const everything = JSON.stringify([...live.saints.keys()].map((slug) => profileOf(live, slug)));
  const drafts = [...editorial.saints, ...editorial.stories, ...editorial.journal, ...editorial.collections, ...editorial.pilgrimages].filter((note) => !isPublic(note) && note.body.length > 80);
  for (const { slug, body } of drafts) {
    const words = JSON.stringify(body.split("\n")[0].slice(0, 80)).slice(1, -1);
    assert.ok(!everything.includes(words), `${slug} is a draft, and the live stage shows it`);
  }
  for (const { between, account, status } of editorial.relations) if (status === "draft" && account) assert.ok(!everything.includes(JSON.stringify(account).slice(1, -1)), `the account of ${between.join(" and ")} is a draft`);
});

test("every address the library hands out leads to one of its own records", () => {
  for (const [address, line] of live.lines) assert.equal(address, line.href);
  for (const saint of live.saints.values()) for (const { href } of [...saint.places, ...saint.traditions]) assert.ok(live.lines.has(href), `${saint.slug} names ${href}`);
});

test("a saint with nothing but a name still has a profile", () => {
  const sparse = [...live.saints.values()].find(({ summary, places }) => !summary && !places.length) ?? [...live.saints.values()].find(({ summary }) => !summary);
  assert.ok(sparse, "the archive has saints without an account");
  const profile = profileOf(live, sparse.slug)!;
  assert.equal(profile.life, undefined);
  assert.equal(profile.lead, undefined);
});

test("an opening does not say what the life says right below it", () => {
  for (const { slug } of live.saints.values()) {
    const { lead, life } = profileOf(live, slug)!;
    if (lead && life) assert.ok(!life.markdown.startsWith(lead.slice(0, 60)), slug);
  }
});
