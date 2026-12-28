import assert from "node:assert/strict";
import { test } from "node:test";
import { plain } from "@/lib/design/titles";
import { doorsOf, entranceTo, experienceIn, hostAfter, type Host } from "./doors";
import type { Essay, Pilgrimage, Saint } from "./records";
import type { Picture } from "./schema";

const art = (src: string) => ({ src }) as Picture;
/** Somebody who can be sat with, unless `sit` is undefined. */
const host = (slug: string, more: Partial<Host> = {}): Host => ({ slug, shortName: slug, sit: `/sit/${slug}` as Host["sit"], ...more });
const walk = {
  slug: "twelve-forests", href: "/experiences/twelve-forests", title: "Twelve *forests*", picture: { src: "own" },
  stops: [{ slug: "vraj", title: "Madhuvana", subtitle: "The first forest", number: 1, saints: [{ slug: "rupa" }] }, { slug: "return", title: "The Return", saints: [{ slug: "rupa" }] }]
} as unknown as Pilgrimage;
const asked = { hosts: [], walks: [], art };

test("whoever cannot be sat with has no door, not even with a painted place", () => {
  assert.equal(doorsOf({ ...asked, of: { kind: "saints", slug: "rupa" }, hosts: [host("rupa", { sit: undefined })] }), undefined);
  assert.equal(doorsOf({ ...asked, of: { kind: "places", slug: "shirdi", name: "Shirdi" }, hosts: [host("sri-shirdi-sai-baba", { sit: undefined })] }), undefined);
  assert.equal(doorsOf({ ...asked, of: { kind: "saints", slug: "rupa" }, hosts: [host("rupa")] })!.first.href, "/sit/rupa");
});

test("a saint invites to sit down, a place sends people on their way", () => {
  const both = { hosts: [host("rupa")], walks: [walk], art };
  assert.equal(doorsOf({ ...both, of: { kind: "saints", slug: "rupa" } })!.first.title, "Sit *with me*");
  const place = doorsOf({ ...both, of: { kind: "places", slug: "vraj" } })!;
  assert.equal(place.first.href, "/experiences/twelve-forests");
  assert.deepEqual(place.others.map(({ title }) => title), ["The first forest", "rupa", "The Lotus Pond"]);
});

test("a stop belongs to the place it lies at, also where the two have different names", () => {
  const named = { ...walk, stops: [{ slug: "vrindavana", at: "vrindavan", title: "Vrindavana", number: 12, saints: [] }] } as unknown as Pilgrimage;
  const waysFrom = (slug: string) => { const { first, others } = doorsOf({ of: { kind: "places", slug }, hosts: [], walks: [named], art })!; return [first, ...others].map(({ href }) => href); };
  assert.deepEqual(waysFrom("vrindavan"), ["/experiences/twelve-forests", "/experiences/twelve-forests#vrindavana"]);
  assert.deepEqual(waysFrom("vrindavana"), ["/experiences/twelve-forests"]);
});

test("a saint is led only to the numbered stops that name them", () => {
  const { others } = doorsOf({ of: { kind: "saints", slug: "rupa" }, hosts: [host("rupa")], walks: [walk], art })!;
  assert.deepEqual(others.map(({ href }) => href), ["/experiences/twelve-forests#vraj", "/experiences/twelve-forests", "/experiences/lotus-pond"]);
});

test("somebody with a thread to another life is also met in the constellation, where the list has room", () => {
  const titles = (walks: Pilgrimage[]) => doorsOf({ of: { kind: "places", slug: "vraj" }, hosts: [host("rupa", { connected: true })], walks, art })!.others.map(({ title }) => title);
  assert.deepEqual(titles([]), ["The Constellation of Saints", "The Lotus Pond"]);
  assert.deepEqual(titles([walk]), ["The first forest", "rupa", "The Constellation of Saints"]);
});

test("whoever sits at exactly this place comes first, then those an editor names for it, then whoever has a painted place", () => {
  const hosts = [host("rupa"), host("sri-shirdi-sai-baba"), host("sri-sitaramdas-omkarnath")];
  const met = (of: Parameters<typeof doorsOf>[0]["of"]) => { const { first, others } = doorsOf({ ...asked, of, hosts })!; return [first.over, others[0].title, others[1].title]; };
  assert.deepEqual(met({ kind: "traditions", slug: "one" }), ["sri-shirdi-sai-baba", "sri-sitaramdas-omkarnath", "rupa"]);
  assert.deepEqual(met({ kind: "traditions", slug: "one", saints: ["rupa", "nobody-to-sit-with"] }), ["rupa", "sri-shirdi-sai-baba", "sri-sitaramdas-omkarnath"]);
  assert.deepEqual(met({ kind: "places", slug: "puri", name: "Puri", saints: ["rupa"] }), ["sri-sitaramdas-omkarnath", "rupa", "sri-shirdi-sai-baba"]);
});

test("a painted room shows its own painting, every other one the pond, and nobody guesses whose words they are", () => {
  const room = (slug: string, more: Partial<Host> = {}) => doorsOf({ ...asked, of: { kind: "saints", slug }, hosts: [host(slug, more)] })!.first;
  const { land } = room("sri-shirdi-sai-baba");
  assert.ok(typeof land !== "string" && land.painting.src.endsWith("-night.webp"));
  assert.equal(room("rupa").land, "lotus-pond");
  assert.deepEqual([room("rupa").line, room("rupa", { whose: "her" }).line], ["A photograph, and words of rupa", "A photograph, and her words"]);
});

test("of two ways, the one that names a saint more often is theirs", () => {
  const twice = { ...walk, slug: "ashtavinayak", href: "/experiences/ashtavinayak", stops: [{ slug: "one", title: "One", number: 1, saints: [{ slug: "rupa" }] }, { slug: "two", title: "Two", number: 2, saints: [{ slug: "rupa" }] }] } as unknown as Pilgrimage;
  const { first, others } = doorsOf({ ...asked, of: { kind: "saints", slug: "rupa" }, walks: [walk, twice] })!;
  assert.equal(first.href, "/experiences/ashtavinayak");
  // The other way is still there, as a link, and so are the stops on both.
  assert.deepEqual(others.map(({ href }) => href), ["/experiences/ashtavinayak#one", "/experiences/ashtavinayak#two", "/experiences/twelve-forests#vraj", "/experiences/twelve-forests"]);
});

test("an experience has the words of Home, and a text leads to the first one it names", () => {
  const forests = entranceTo("twelve-forests")!;
  assert.deepEqual([forests.over, plain(forests.title), forests.action, forests.land], ["Pilgrimage", "The Twelve Forests of Vraj", "Follow the Yamuna", "twelve-forests"]);
  assert.equal(entranceTo("somewhere-else"), undefined);
  assert.equal(experienceIn("Take a journey through the [Ashtavinayak pilgrimage](/experiences/ashtavinayak#pali), or [another](/experiences/constellation)."), "ashtavinayak");
  assert.equal(experienceIn("Read more about [Morya Gosavi](/saints/morya-gosavi)."), undefined);
});

test("after a text people sit with whoever its poster names, or with the first of its saints, and after an essay about several with nobody", () => {
  const saint = (name: string, more: Partial<Saint> = {}) => ({ slug: name, shortName: `Sri ${name}`, href: `/saints/${name}`, sit: `/sit/${name}`, ...more }) as Saint;
  const [ma, baba] = [saint("Ma"), saint("Baba")];
  const roy = saint("Roy", { sit: undefined }), devotee = saint("Devotee", { href: undefined, sit: undefined });
  const met = (kind: Essay["kind"], over: string, ...saints: Saint[]) => hostAfter({ kind, over, saints })?.slug;
  assert.equal(met("Story", "Baba", ma, baba), "Baba");
  assert.equal(met("Story", "Roy", ma, roy), "Ma");
  assert.equal(met("Film", "Devotee", devotee, baba), "Baba");
  assert.equal(met("Story", "Roy", roy, baba), undefined);
  assert.equal(met("Journal", "Baba", ma, baba), "Baba");
  assert.equal(met("Journal", "Essay", devotee, baba), "Baba");
  assert.equal(met("Journal", "Essay", ma, baba), undefined);
});
