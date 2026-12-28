import assert from "node:assert/strict";
import { test } from "node:test";
import { inTurn, moreLike } from "./order";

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
  assert.deepEqual(slugs(inTurn(readings, "saints", "baba")), ["his tradition", "his own", "a guest", "everybody", "an essay"]);
});

test("the essay that is most about the saint comes last, beside the first poster of an endless row, unless there are only essays", () => {
  const essays = [text("about others", { kind: "Journal", saints: ["kabir", "baba"] }), text("about him", { kind: "Journal", saints: ["baba"] })];
  assert.deepEqual(slugs(inTurn([...essays, text("film", { kind: "Film", saints: ["baba"] })], "saints", "baba")), ["film", "about others", "about him"]);
  assert.deepEqual(slugs(inTurn(essays, "saints", "baba")), ["about him", "about others"]);
  assert.deepEqual(slugs(inTurn([text("one", { kind: "Collection" }), text("two", { kind: "Collection" })], "places", "shirdi")), ["one", "two"]);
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
