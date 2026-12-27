import assert from "node:assert/strict";
import { test } from "node:test";
import { moreLike, toBeginWith } from "./order";

const named = (...slugs: string[]) => slugs.map((slug) => ({ slug }));
type Text = Parameters<typeof moreLike>[0];
let ground = 0;
const GROUNDS = ["marigold", "indigo", "blush", "forest", "vermilion", "sky"] as const;
/** Only what the order depends on. */
const text = (slug: string, more: { kind?: Text["kind"]; saints?: string[]; places?: string[]; traditions?: string[]; collections?: string[]; echoes?: string[] } = {}) => ({
  slug, href: `/stories/${slug}`, kind: more.kind ?? "Story", ground: GROUNDS[(ground += 1) % GROUNDS.length],
  saints: named(...more.saints ?? []), places: named(...more.places ?? []), traditions: named(...more.traditions ?? []), collections: named(...more.collections ?? []),
  echoes: (more.echoes ?? []).map((echo) => ({ reading: { href: `/stories/${echo}` } }))
}) as unknown as Text;
const slugs = (texts: Array<{ slug: string }>) => texts.map(({ slug }) => slug);

test("a collection leads and a story follows, each of them the one that is most about the saint", () => {
  const readings = [
    text("a guest", { saints: ["shama", "baba"] }), text("his own", { saints: ["baba"] }), text("an essay", { kind: "Journal", saints: ["baba"] }),
    text("everybody", { kind: "Collection", saints: ["kabir", "nanak", "baba"] }), text("his tradition", { kind: "Collection", saints: ["baba", "shama"] })
  ];
  const { first, rest } = toBeginWith(readings, "saints", "baba");
  assert.deepEqual(slugs(first), ["his tradition", "his own"]);
  assert.deepEqual(slugs(rest), ["everybody", "a guest", "an essay"]);
});

test("two lead even where one kind is missing, and one alone stays alone", () => {
  assert.deepEqual(slugs(toBeginWith([text("essay", { kind: "Journal", saints: ["baba"] }), text("film", { kind: "Film", saints: ["baba"] })], "saints", "baba").first), ["film", "essay"]);
  assert.deepEqual(slugs(toBeginWith([text("one", { kind: "Collection" }), text("two", { kind: "Collection" }), text("three", { kind: "Collection" })], "places", "shirdi").first), ["one", "two"]);
  assert.deepEqual(toBeginWith([text("alone")], "saints", "baba").rest, []);
});

test("more like this begins with what has most in common, and shows neither the text itself nor its echoes nor anything twice", () => {
  const reading = text("two rupees", { saints: ["baba"], places: ["shirdi"], collections: ["sai"], echoes: ["an echo"] });
  const all = [text("far"), text("farther", { kind: "Film" }), reading, text("same place", { places: ["shirdi"] }), text("same saint and collection", { saints: ["baba"], collections: ["sai"] }), text("an echo", { saints: ["baba"] })];
  const row = moreLike(reading, all);
  assert.deepEqual(slugs(row).slice(0, 2).toSorted(), ["same place", "same saint and collection"]);
  assert.deepEqual(slugs(row).slice(2).toSorted(), ["far", "farther"]);
  assert.equal(new Set(slugs(row)).size, row.length);
  assert.deepEqual(slugs(moreLike(reading, all, 1)), ["same saint and collection"]);
});

test("a film is followed by other films once nothing more has to do with it", () => {
  const film = text("film", { kind: "Film" });
  assert.deepEqual(slugs(moreLike(film, [text("story"), film, text("other film", { kind: "Film" })], 1)), ["other film"]);
});
