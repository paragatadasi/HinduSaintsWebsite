/** Reads the real content, because the promise is about that: what an editor has not published never leaves the preview. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { labelOf } from "@/lib/design/names";
import { buildLibrary, gatheringOf, profileOf, uniqueSources, waitingIn } from "./build";
import { readShelves } from "./files";
import { ArchiveSaint } from "./schema";
import { inAlphabet, portraitsIn } from "./text";

const { archive, editorial, art } = readShelves();
const live = buildLibrary(false);
const isPublic = ({ status }: { status: string }) => status === "published";
/** The archive as if nobody had written about its relations. */
const archiveAlone = buildLibrary(false, { archive, art, editorial: { ...editorial, relations: [] } });

test("the live stage holds what is published, and nothing else", () => {
  assert.deepEqual([...live.saints.keys()].toSorted(), [...new Set([...archive.saints, ...editorial.saints.filter(isPublic)].map(({ slug }) => slug))].toSorted());
  assert.equal(live.stories.size, editorial.stories.filter(isPublic).length);
  assert.equal(live.essays.size, editorial.journal.filter(isPublic).length);
  assert.equal(live.collections.size, editorial.collections.filter(isPublic).length);
  assert.equal(live.pilgrimages.size, editorial.pilgrimages.filter(isPublic).length);
  assert.ok([live.saints, live.places, live.traditions, live.stories, live.essays, live.collections, live.pilgrimages].every((shelf) => [...shelf.values()].every(({ draft }) => !draft)));
});

test("whatever editors publish first, nobody stands on the live stage as a draft or without a thread", () => {
  const publish = <T>(notes: T[]) => notes.map((note) => ({ ...note, status: "published" as const }));
  const { places, traditions, circles, relations } = buildLibrary(false, { archive, art, editorial: { ...editorial, places: publish(editorial.places), traditions: publish(editorial.traditions), circles: publish(editorial.circles) } });
  assert.ok([...places.values(), ...traditions.values()].every(({ draft }) => !draft));
  const connected = new Set(relations.flatMap(({ between }) => between));
  for (const { slug, saints } of circles) assert.ok(saints.every((saint) => connected.has(saint)), slug);
});

test("not one word of a draft is on the live stage, unless something published says the same", () => {
  // Everything a page can show, and each record once: a collection and its essays name each other.
  const seen = new Set<object>();
  const once = (_: string, value: unknown) => { if (typeof value !== "object" || !value) return value; if (seen.has(value)) return undefined; seen.add(value); return value; };
  const texts = [live.stories, live.essays, live.collections, live.pilgrimages].flatMap((shelf) => [...shelf.values()]);
  const gatherings = (["places", "traditions"] as const).flatMap((kind) => [...live[kind].keys()].map((slug) => gatheringOf(live, kind, slug)));
  // The site links names by itself, so all of it is compared without links to saints.
  const plain = (json: string) => json.replace(/\[([^\]]+)\]\(\/saints\/[\w-]+\)/g, "$1");
  const everything = plain(JSON.stringify([[...live.saints.keys()].map((slug) => profileOf(live, slug)), texts, gatherings], once));
  assert.ok(texts.every(({ text: { markdown } }) => everything.includes(JSON.stringify(plain(markdown).slice(0, 80)).slice(1, -1))));
  const published = plain(JSON.stringify([archive, Object.values(editorial).flatMap((shelf) => shelf.filter(isPublic))]));
  const isLeaked = (words: string) => everything.includes(words) && !published.includes(words);
  const drafts = [...editorial.saints, ...editorial.saintDrafts, ...editorial.stories, ...editorial.journal, ...editorial.collections, ...editorial.pilgrimages, ...editorial.places, ...editorial.traditions].filter((note) => !isPublic(note) && note.body.length > 80);
  for (const { slug, body } of drafts) {
    const words = JSON.stringify(plain(body).split("\n")[0].slice(0, 80)).slice(1, -1);
    assert.ok(!isLeaked(words), `${slug} is a draft, and the live stage shows it`);
  }
  for (const { slug, words } of editorial.saints) for (const { text, status } of words ?? []) if (status === "draft") assert.ok(profileOf(live, slug)?.words.every((shown) => shown.text !== text), `“${text}” waits for an editor, and the live stage shows it for ${slug}`);
  for (const { between, account, status } of editorial.relations) if (status === "draft" && account) assert.ok(!isLeaked(plain(JSON.stringify(account).slice(1, -1))), `the account of ${between.join(" and ")} is a draft`);
  for (const { between, echo, status } of editorial.echoes) if (status === "draft") assert.ok(!isLeaked(JSON.stringify(echo).slice(1, -1)), `the echo of ${between.join(" and ")} is a draft`);
});

test("on the live stage no text leads to a draft, and its words stay", () => {
  const drafts = new Set(waitingIn(editorial, archive));
  const [approved, preview] = [live, buildLibrary(true)].map((library) => new Map([library.stories, library.essays, library.collections, library.pilgrimages].flatMap((shelf) => [...shelf.values()]).map(({ href, text }) => [href, text.markdown])));
  const isBroken = (markdown: string) => [...markdown.matchAll(/\]\((\/[^)#?\s]*)/g)].some(([, to]) => drafts.has(to));
  assert.ok(drafts.size && [...approved.values()].every((markdown) => !isBroken(markdown)));
  const words = (markdown: string) => markdown.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  for (const [href, markdown] of approved) assert.equal(words(markdown), words(preview.get(href)!), href);
});

test("no page gives a post or a page of our own as a source", () => {
  const library = buildLibrary(true);
  const texts = [library.stories, library.essays, library.collections, library.pilgrimages].flatMap((shelf) => [...shelf.values()]);
  const gatherings = [...[...library.places.keys()].map((slug) => gatheringOf(library, "places", slug)), ...[...library.traditions.keys()].map((slug) => gatheringOf(library, "traditions", slug))];
  const profiles = [...library.saints.keys()].flatMap((slug) => profileOf(library, slug) ?? []);
  const named = [...texts, ...gatherings, ...profiles].flatMap((record) => record?.sources ?? []);
  named.push(...[...library.relations, ...profiles.flatMap(({ words }) => words)].flatMap(({ source }) => source ?? []));
  assert.ok(named.length > 100);
  assert.deepEqual(named.filter(({ title, href = "" }) => href.includes("instagram.com") || title.includes("Hindu Saints")), []);
});

test("a source stands once, as whoever names it first gives it", () => {
  const book = { title: "A book", href: "https://example.org/book", part: "Childhood" };
  assert.deepEqual(uniqueSources([book, undefined, { title: "The same book", href: book.href, part: "Further reading" }, { title: "Another book" }]), [book, { title: "Another book" }]);
});

test("a portrait in a text is the photograph of Sit with me, or the picture the text has chosen", () => {
  const { stories, essays, saints, sittings } = buildLibrary(true);
  const shown = [...stories.values(), ...essays.values()].flatMap(({ text }) => portraitsIn(text.markdown).map(({ slug, picture }) => ({ slug, picture, portrait: text.saints[slug]?.portrait })));
  assert.ok(shown.length > 60 && shown.some(({ picture }) => picture));
  for (const { slug, picture, portrait } of shown) assert.equal(portrait?.src, picture ?? sittings.get(slug)?.photograph.src ?? saints.get(slug)?.portrait?.src, slug);
});

test("the longer text of a place waits until somebody has approved it, on the preview as well", () => {
  const { places } = buildLibrary(true);
  for (const { slug, status } of editorial.places) assert.ok(status === "published" || !places.get(slug)!.text, slug);
});

test("a place leads to the chapters that tell of it, whether our note or the archive holds the life", () => {
  const moments = editorial.saints.filter(isPublic).flatMap(({ slug, moments: all }) => all.map((moment) => ({ slug, ...moment })));
  assert.ok(moments.length > 6);
  for (const { slug, place, chapters } of moments) assert.deepEqual(gatheringOf(live, "places", place)?.moments[slug]?.chapters.map(({ title }) => title), chapters, `${slug}, ${place}`);
});

test("a place leads to the traditions named for it, and then to all others its saints belong to, none of them twice", () => {
  const library = buildLibrary(true);
  for (const { slug, traditions, saints } of library.places.values()) {
    const others = gatheringOf(library, "places", slug)!.others.map((one) => one.slug), named = traditions.map((one) => one.slug);
    assert.deepEqual(others.toSorted(), [...new Set([...named, ...saints.flatMap((saint) => saint.traditions.map((one) => one.slug))])].toSorted(), slug);
    assert.deepEqual(others.slice(0, named.length).toSorted(), named.toSorted(), slug);
  }
});

test("whoever has a line of their own leaves the wider tradition, once that line is shown, and nobody else does", () => {
  const [wide] = live.traditions.values(), [first, second] = wide.saints;
  const line = (status: "draft" | "published") => ({ slug: "a-line", status, name: "A line", saints: [first.slug], insteadOf: [wide.slug], places: [], sources: [], body: "" });
  const given = (status: "draft" | "published", drafts = false) => buildLibrary(drafts, { archive, art, editorial: { ...editorial, traditions: [...editorial.traditions, line(status)] } });
  const where = (library: typeof live, { slug }: { slug: string }) => library.saints.get(slug)!.traditions.map((one) => one.slug);
  for (const library of [given("published"), given("draft", true)]) {
    assert.ok(where(library, first).includes("a-line") && !where(library, first).includes(wide.slug));
    assert.ok(where(library, second).includes(wide.slug));
    assert.ok(!library.traditions.get(wide.slug)!.saints.some(({ slug }) => slug === first.slug));
  }
  assert.deepEqual(where(given("draft"), first), where(live, first));
});

test("every address the library hands out leads to one of its own records", () => {
  for (const [address, line] of live.lines) assert.equal(address, line.href);
  for (const saint of live.saints.values()) for (const { href } of [...saint.places, ...saint.traditions]) assert.ok(live.lines.has(href), `${saint.slug} names ${href}`);
});

test("a story carries the name of its first saint, or of whom it is about, never that of a place", () => {
  const { stories, saints, places } = buildLibrary(true);
  const placeNames = new Set([...places.values()].map(({ name }) => name));
  for (const { slug, about, saints: [first] } of editorial.stories) {
    const { over } = stories.get(slug)!;
    assert.equal(over, about ?? labelOf(saints.get(first)!.shortName));
    assert.ok(!placeNames.has(over!), slug);
  }
});

test("an essay and a story lead back to every collection they stand in, and before everybody no collection holds a draft", () => {
  for (const library of [buildLibrary(true), live]) {
    for (const collection of library.collections.values()) {
      for (const told of [...collection.essays, ...collection.stories]) assert.ok(told.collections.includes(collection), `${told.slug} does not know ${collection.slug}`);
    }
  }
  for (const { essays, stories } of live.collections.values()) assert.ok([...essays, ...stories].every(({ draft }) => !draft));
});

test("lists stand in the order of the alphabet, as in a library: The, A and An do not count", () => {
  assert.deepEqual(["Two *peacocks*", "The jug of *fragrant oil*", "Karmabai’s *khichari*", "A song", "An ant", "Theatre"].toSorted(inAlphabet), ["An ant", "The jug of *fragrant oil*", "Karmabai’s *khichari*", "A song", "Theatre", "Two *peacocks*"]);
  const { stories, places, traditions } = buildLibrary(true);
  const titles = [[...stories.values()].map(({ title }) => title), [...places.values()].map(({ name }) => name), [...traditions.values()].map(({ name }) => name)];
  for (const shelf of titles) assert.deepEqual(shelf, shelf.toSorted(inAlphabet));
});

test("a saint with nothing but a name still has a profile", () => {
  const nobody = ArchiveSaint.parse({ slug: "nobody", name: "Nobody", sortName: "Nobody" });
  const profile = profileOf(buildLibrary(false, { archive: { ...archive, saints: [...archive.saints, nobody] }, art, editorial }), "nobody")!;
  assert.equal(profile.life, undefined);
  assert.equal(profile.lead, undefined);
});

test("whoever is published gets a profile, even if a note says that they have none", () => {
  const { slug, name } = editorial.saints.find(({ page }) => !page)!;
  assert.equal(buildLibrary(true).saints.get(slug)!.href, undefined);
  const record = ArchiveSaint.parse({ slug, name, sortName: name });
  assert.ok(profileOf(buildLibrary(true, { archive: { ...archive, saints: [...archive.saints, record] }, art, editorial }), slug));
});

test("a life that nobody has approved yet is on the preview, and the live stage keeps the note before it", () => {
  const before = editorial.saints.find((note) => !note.page && isPublic(note))!;
  const life = { ...before, status: "draft" as const, page: true, body: "## A chapter\n\nNobody has approved this yet." };
  const shelves = { archive, art, editorial: { ...editorial, saintDrafts: [life] } };
  assert.match(profileOf(buildLibrary(true, shelves), life.slug)!.life!.markdown, /Nobody has approved/);
  assert.equal(profileOf(buildLibrary(false, shelves), life.slug), undefined);
});

test("an opening does not say what the life says right below it", () => {
  for (const { slug } of live.saints.values()) {
    const { lead, life } = profileOf(live, slug) ?? {};
    if (lead && life) assert.ok(!life.markdown.startsWith(lead.slice(0, 60)), slug);
  }
});

test("dates are printed as they are known", () => {
  const datesOf = (slug: string) => live.saints.get(slug)?.dates;
  assert.equal(datesOf("sant-sri-gora-kumbhar"), "c. 1267–1317");
  assert.equal(datesOf("sri-gauthama-buddha"), "c. 563 BCE–c. 483 BCE");
  assert.equal(datesOf("sri-kanhopatra-of-pandharpur"), "15th Century");
  assert.equal(datesOf("sri-madhu-pandit-goswami"), "Born c. 1480");
});

test("dates noted for a machine are written out, and a doubt between two years stays", () => {
  const textOf = (slug: string, date: "born" | "samadhi") => live.saints.get(slug)?.[date]?.text;
  assert.equal(textOf("sri-swami-keshavanandji", "samadhi"), "October 1942");
  assert.equal(textOf("sri-pant-maharaj", "born"), "3 September 1855 (Gokulashtami)");
  assert.equal(textOf("sri-surendra-prashad-pandey", "samadhi"), "30 November 2014");
  assert.equal(textOf("sri-ramakrishna-paramahamsa", "born"), "18 February 1836, Kamarpukur, Bengal, India");
  assert.equal(textOf("sri-jiva-goswami", "born"), "1511/13");
});

test("a relation without an account says what the archive records, and no more", () => {
  const relationOf = (one: string, other: string) => archiveAlone.relations.find(({ between }) => between.includes(one) && between.includes(other))!;
  const marriage = relationOf("sri-yogmaya-devi", "sri-vijay-krishna-goswami");
  assert.deepEqual([marriage.kind, marriage.as], ["family", { "sri-yogmaya-devi": "Wife", "sri-vijay-krishna-goswami": "Husband" }]);
  assert.equal(relationOf("sri-meher-baba", "sri-hazrat-babajan").as?.["sri-hazrat-babajan"], "Guru");
  assert.equal(relationOf("sri-janabai", "sri-namdev-maharaj").kind, "association");
});
