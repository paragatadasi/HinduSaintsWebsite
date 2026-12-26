import assert from "node:assert/strict";
import { test } from "node:test";
import { doorsOf, type Host } from "./doors";
import type { Pilgrimage } from "./records";
import type { Picture, Words } from "./schema";

const art = (src: string) => ({ src }) as Picture;
const said = { text: "Do not get lost" } as Words;
const host = (slug: string, more: Partial<Host> = {}): Host => ({ slug, shortName: slug, words: [], ...more });
const walk = {
  slug: "twelve-forests", href: "/experiences/twelve-forests", title: "Twelve *forests*", picture: { src: "own" },
  stops: [{ slug: "vraj", title: "Madhuvana", subtitle: "The first forest", number: 1, saints: [{ slug: "rupa" }] }, { slug: "return", title: "The Return", saints: [{ slug: "rupa" }] }]
} as unknown as Pilgrimage;
const asked = { hosts: [], walks: [], art };

test("a saint without words, an invitation or a painted place has no door", () => {
  assert.equal(doorsOf({ ...asked, of: { kind: "saints", slug: "rupa" }, hosts: [host("rupa")] }), undefined);
  assert.ok(doorsOf({ ...asked, of: { kind: "saints", slug: "rupa" }, hosts: [host("rupa", { words: [said] })] }));
});

test("a saint invites to sit down, a place sends people on their way", () => {
  const both = { hosts: [host("rupa", { words: [said] })], walks: [walk], art };
  assert.equal(doorsOf({ ...both, of: { kind: "saints", slug: "rupa" } })!.first.title, "Sit with me");
  const place = doorsOf({ ...both, of: { kind: "places", slug: "vraj" } })!;
  assert.equal(place.first.href, "/experiences/twelve-forests");
  assert.deepEqual(place.others.map(({ title }) => title), ["The first forest", "rupa", "The Lotus Pond"]);
});

test("a saint is led only to the numbered stops that name them", () => {
  const { others } = doorsOf({ of: { kind: "saints", slug: "rupa" }, hosts: [host("rupa", { words: [said] })], walks: [walk], art })!;
  assert.deepEqual(others.map(({ href }) => href), ["/experiences/twelve-forests#vraj", "/experiences/twelve-forests", "/experiences/lotus-pond"]);
});

test("somebody with a thread to another life is also met in the constellation, where the list has room", () => {
  const titles = (walks: Pilgrimage[]) => doorsOf({ of: { kind: "places", slug: "vraj" }, hosts: [host("rupa", { words: [said], connected: true })], walks, art })!.others.map(({ title }) => title);
  assert.deepEqual(titles([]), ["The Constellation of Saints", "The Lotus Pond"]);
  assert.deepEqual(titles([walk]), ["The first forest", "rupa", "The Constellation of Saints"]);
});

test("whoever has a painted place comes first, and nobody guesses whose words they are", () => {
  const { first, others } = doorsOf({ ...asked, of: { kind: "traditions", slug: "one" }, hosts: [host("rupa", { words: [said] }), host("sri-shirdi-sai-baba")] })!;
  assert.deepEqual([first.over, first.ground, others[0].title], ["sri-shirdi-sai-baba", "night", "rupa"]);
  const portrait = { kind: "photograph" } as Host["portrait"];
  const words = (whose?: Host["whose"]) => doorsOf({ ...asked, of: { kind: "saints", slug: "rupa" }, hosts: [host("rupa", { portrait, words: [said], whose })] })!.first.words;
  assert.deepEqual([words(), words("her")], ["A photograph, and words of rupa", "A photograph, and her words"]);
});
