import assert from "node:assert/strict";
import { test } from "node:test";
import type { Route } from "next";
import { buildLibrary, profileOf } from "./build";
import { readShelves } from "./files";
import { linkerFor, waysToSay } from "./people";

const person = (slug: string, name: string, { shortName = name, alsoKnownAs = [] as string[], page = true } = {}) =>
  ({ slug, name, shortName, alsoKnownAs, href: page ? (`/saints/${slug}` as Route) : undefined });
const link = linkerFor([
  person("ramakrishna", "Sri Paramahansa Ramakrishna", { shortName: "Sri Ramakrishna", alsoKnownAs: ["Ramakrishna Paramahamsa"] }),
  person("ramakrishnananda", "Sri Avatar Digambar Bhagavan Ramakrishnananda", { shortName: "Bhagavan Ramakrishnananda" }),
  person("samarth", "Swami Akkalkot Maharaj", { shortName: "Swami Samarth of Akkalkot" }),
  person("godavari", "Sri Godavari Mata"),
  person("ramaiah", "Sri Yogi S.A.A.Ramaiah"),
  person("namdev", "Sri Namdev Maharaj"),
  person("bholanath", "Sri Ramani Mohan Chakrabarti (Bholanath)", { shortName: "Bholanath" }),
  person("brahmananda", "Swami Brahmananda"), person("guru-dev", "Swami Brahmananda Saraswati"),
  person("ramdas", "Sri Ramdas Babaji Maharaj"), person("ramdas-of-bengal", "Sri Ramdas Babaji Maharaj of Bengal"),
  person("bhaktisiddhanta", "Bhaktisiddhanta Sarasvati Thakura Goswami", { shortName: "Bhaktisiddhanta Sarasvati" }),
  person("sri-chaitanya", "Sri Chaitanya Mahaprabhu"), person("mirabai", "Mirabai", { page: false })
], ["Akkalkot"]);
const linked = (text: string, options?: Parameters<typeof link>[1]) => [...link(text, options).matchAll(/\[([^\]]+)\]\(\/saints\/([\w-]+)\)/g)].map(([, words, slug]) => `${words} = ${slug}`);

test("a name leads to its page once, where it comes up first, with the titles that belong to it", () => {
  assert.equal(link("Once Sri Ramakrishna wept. Ramakrishna’s wife saw it."), "Once [Sri Ramakrishna](/saints/ramakrishna) wept. Ramakrishna’s wife saw it.");
  assert.deepEqual(linked("Ramakrishna’s room"), ["Ramakrishna = ramakrishna"]);
  assert.deepEqual(linked("They met Sri Ramakrishna Paramahamsa, Godavari Mataji and Yogi S. A. A. Ramaiah."), ["Sri Ramakrishna Paramahamsa = ramakrishna", "Godavari Mataji = godavari", "Yogi S. A. A. Ramaiah = ramaiah"]);
  assert.deepEqual(linked("Swami Samarth of Akkalkot sat there."), ["Swami Samarth of Akkalkot = samarth"]);
  assert.deepEqual(linked("He found Srila Bhaktisiddhanta Sarasvati Thakura."), ["Srila Bhaktisiddhanta Sarasvati Thakura = bhaktisiddhanta"]);
});

test("nobody is linked in headings, quotations, italics and links, nor without a page", () => {
  const text = "## Ramakrishna\n\n> Ramakrishna said it.\n>\n> — Ramakrishna\n\n“Go to Ramakrishna,” she said. *Life of Ramakrishna* is a book. [Ramakrishna’s town](/places/kamarpukur) is small. Mirabai sang.";
  assert.equal(link(text), text);
  assert.equal(link("[Ramakrishna](/saints/ramakrishna) wept. Ramakrishna laughed."), "[Ramakrishna](/saints/ramakrishna) wept. Ramakrishna laughed.");
  for (const portrait of ["![Ramakrishna](saint:ramakrishna)", "![Ramakrishna](saint:ramakrishna \"/art/portraits/another.webp\")"]) assert.equal(link(`${portrait}\n\nRamakrishna wept.`), `${portrait}\n\nRamakrishna wept.`);
});

test("a name that belongs to something or somebody else stays as it is", () => {
  assert.deepEqual(linked("The Ramakrishna Mission, the Ramakrishna order, Gadadhar Ramakrishna Datta, Akkalkot."), []);
  assert.deepEqual(linked("Swami Ramakrishnananda went to Madras."), []);
  assert.deepEqual(linked("Bhagavan Ramakrishnananda was silent."), ["Bhagavan Ramakrishnananda = ramakrishnananda"]);
  assert.deepEqual(linked("Swami Brahmananda Saraswati came. Later Swami Brahmananda left."), ["Swami Brahmananda Saraswati = guru-dev"]);
});

test("a first name, or one that two people share, means whoever belongs to the text", () => {
  assert.deepEqual(linked("His disciple Namdev came. His parents named him Bholanath."), []);
  assert.deepEqual(linked("His disciple Namdev came. She married Bholanath.", { about: ["namdev", "bholanath"] }), ["Namdev = namdev", "Bholanath = bholanath"]);
  assert.deepEqual(linked("He met Ramdas Babaji."), []);
  assert.deepEqual(linked("He met Ramdas Babaji.", { about: ["ramdas"] }), ["Ramdas Babaji = ramdas"]);
});

test("a text does not link whom it is about, nor a page the same person twice", () => {
  const met = new Set<string>();
  assert.deepEqual(linked("Sri Ramakrishna met Chaitanya Mahaprabhu in a vision.", { not: ["ramakrishna"] }), ["Chaitanya Mahaprabhu = sri-chaitanya"]);
  assert.deepEqual(["Chaitanya Mahaprabhu bathed here.", "Chaitanya Mahaprabhu danced here."].flatMap((text) => linked(text, { met })), ["Chaitanya Mahaprabhu = sri-chaitanya"]);
});

test("every way to say a name still says whose it is", () => {
  const ways = (name: string, more?: Parameters<typeof person>[2]) => waysToSay(person("one", name, more)).filter(({ clear }) => clear).map(({ way }) => way);
  assert.ok(ways("Sri Kabir Devji").includes("Kabir"));
  assert.ok(!ways("Sri Narayan Maharaj").includes("Narayan") && !ways("Sri Gajanan Maharaj").includes("Gajanan") && !ways("Sri Sarada Devi", { alsoKnownAs: ["Holy Mother"] }).includes("Holy Mother"));
});

test("in the library, no text links its own saint, and a namesake stays without a link", () => {
  const library = buildLibrary(true), { namesakes } = readShelves();
  const slugsIn = (markdown = "") => [...markdown.matchAll(/(?<!!)\[[^\]]+\]\(\/saints\/([\w-]+)\)/g)].map((match) => match[1]);
  for (const slug of library.saints.keys()) assert.ok(!slugsIn(profileOf(library, slug)?.life?.markdown).includes(slug), slug);
  const shelves = { saints: { get: (slug: string) => ({ text: profileOf(library, slug)?.life }) }, stories: library.stories, journal: library.essays, collections: library.collections, places: library.places, traditions: library.traditions, experiences: library.pilgrimages };
  for (const [address, others] of Object.entries(namesakes)) {
    const [, shelf, slug] = address.split("/") as [string, keyof typeof shelves, string], text = shelves[shelf]?.get(slug)?.text;
    assert.ok(text, `content/namesakes.json: nothing is written at ${address}`);
    for (const other of Object.keys(others)) assert.ok(library.saints.has(other) && !slugsIn(text.markdown).includes(other), `${address}: ${other}`);
  }
});
