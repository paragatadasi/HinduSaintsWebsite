/**
 * Copies what hindusaints.org publishes today into content/archive/: saints, traditions, places and posts.
 *
 *   npm run content:pull                                     fetches everything, at most four requests at a time
 *   npm run content:pull -- --feed <file> --cache <folder>   uses files that are already on this computer
 *
 * Most of it comes from the public feed of the museum's entrance screen. Full dates, long accounts, sources, galleries
 * and the complete list of places are only on the pages, so those are read too. What was fetched stays in .cache/:
 * pictures for good, pages for an hour, so that a pull that was interrupted goes on where it stopped.
 * A folder given with --cache is laid out in the same way and is only read. What it lacks is fetched into .cache/.
 *
 * After a change in the CMS the site answers the next visit of a page with its old copy, and makes a new one for the visit
 * after that. So every page is visited twice, and only the second answer counts. The feed is asked until two answers agree.
 *
 * The site's words are copied as they are, mistakes included. Correct those on hindusaints.org, then pull again
 * (within the same hour, delete .cache/pages first).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { z } from "zod";
import moved from "../content/moved.json";
import { coverGround } from "../lib/design/cover-ground";
import { ArchivePlace, ArchivePost, ArchiveSaint, ArchiveTradition, type DateOf, type Picture, type Portrait, type Source } from "../lib/library/schema";

const SITE = "https://hindusaints.org";
const CACHE = path.resolve(".cache");
/** Has the entrance screen's face finder, and the corrections people made to what it found. */
const KIOSK = path.resolve("../kiosk/content");

type Focus = { x: number; y: number };
/** Where to look in a portrait when no editor has said it. */
const USUAL_FOCUS: Focus = { x: 50, y: 30 };

/** Centre x, centre y, width and height as fractions of the picture. What the finder found also says how sure it is. */
type Face = [x: number, y: number, width: number, height: number, sure?: number];
type FaceReport = Record<string, { faces: Face[] }>;

type FeedSaint = {
  id: string; name: string; sortName: string; dates?: string; born?: number; samadhi?: number; about?: string;
  portrait?: { src: string; focus?: Focus };
  places: Array<{ id: string; name: string }>;
  traditions: string[];
  related: Array<{ id: string; as?: string }>;
};
type Feed = {
  version: string;
  saints: FeedSaint[];
  traditions: Array<{ id: string; name: string; saints: string[] }>;
  places: Array<{ id: string; scope: "place" | "state"; latitude: number; longitude: number }>;
  stories: Array<{ id: string; url: string; postedAt: string; caption?: string; slides: string[]; video?: string; saints: string[] }>;
};

async function pull() {
  const { values: options } = parseArgs({ options: { feed: { type: "string" }, cache: { type: "string" } } });
  const cache = openCache(options.cache);
  const feed = options.feed ? JSON.parse(await readFile(options.feed, "utf8")) as Feed : await fetchFeed();

  const twice = feed.saints.map(({ id }) => slugOf("saints", id)).filter((slug, index, all) => all.indexOf(slug) !== index);
  if (twice.length) throw new Error(`Two records are published for ${twice.join(", ")}, and both have the same address here (content/moved.json). Keep one of them in the CMS`);

  await cache.wake(["/map", ...feed.saints.map(({ id }) => `/saints/${id}`)]);

  // The map links to every place that has a page. The saints alone would not do, because some name only their main places.
  const onMap = [...(await cache.page("/map")).matchAll(/href="\/places\/([a-z0-9-]+)"/g)].map((match) => match[1]);
  if (!onMap.length) throw new Error("/map no longer links to its places the way this script expects");
  const allPlaces = [...new Set([...onMap, ...feed.saints.flatMap(({ places }) => places.map(({ id }) => id))])];
  await cache.wake(allPlaces.map((slug) => `/places/${slug}`));

  const portraits = feed.saints.flatMap(({ portrait }) => portrait ? [portrait.src] : []);
  const files = new Map(await fourAtOnce(portraits, async (src) => [src, await cache.picture(src)] as const));
  const faces = findFaces(files, options.cache);
  const saints = (await fourAtOnce(feed.saints, (saint) => describeSaint(saint, cache, faces)))
    .toSorted((left, right) => compare(left.sortName, right.sortName) || compare(left.slug, right.slug));
  /** Every list of saints stands in the order of saints.json, and names nobody who is not in it. */
  const inOrder = (ids: string[]) => saints.map(({ slug }) => slug).filter((slug) => ids.some((id) => slugOf("saints", id) === slug));

  const known = new Set(feed.saints.map(({ id }) => id)), unknown = new Set<string>();
  const places = await fourAtOnce(allPlaces, async (slug) => {
    const page = readPlacePage(await cache.page(`/places/${slug}`));
    for (const saint of page.saints) if (!known.has(saint)) unknown.add(saint);
    const point = feed.places.find(({ id }) => id === slug);
    return { slug, name: page.name, region: page.region, scope: point?.scope, at: point && { latitude: point.latitude, longitude: point.longitude }, saints: inOrder(page.saints) };
  });
  const old = places.filter(({ slug, saints: here }) => feed.saints.some((saint) => saint.places.some(({ id }) => id === slug) && !here.includes(slugOf("saints", saint.id))));
  if (unknown.size) throw new Error(`Places name ${[...unknown].join(", ")}, whom the feed does not know. It is an old copy: pull again in a minute`);
  if (old.length) throw new Error(`Saints say they belong to ${old.map(({ slug }) => slug).join(", ")}, and the pages of these places do not know it. They are old copies: delete .cache/pages, and pull again in a minute`);

  // Everything is checked before the first file is written, so a pull changes all four or none.
  const archive = {
    saints: check("saints", ArchiveSaint, saints),
    traditions: check("traditions", ArchiveTradition, asOne(feed.traditions)
      .map((tradition) => ({ slug: tradition.id, name: tradition.name, saints: inOrder(tradition.saints) }))
      .toSorted(byName)),
    places: check("places", ArchivePlace, places.toSorted(byName)),
    posts: check("posts", ArchivePost, feed.stories
      .map((post) => ({
        id: post.id, href: post.url, postedAt: post.postedAt, caption: withoutOurRelics(post.caption ?? ""),
        slides: post.slides.filter((slide) => !PAGES_LEFT_OUT.some((page) => slide.includes(page))), film: post.video, saints: post.saints.map((id) => slugOf("saints", id))
      }))
      .toSorted((left, right) => right.postedAt.localeCompare(left.postedAt) || compare(left.id, right.id)))
  };
  for (const [name, records] of Object.entries(archive)) {
    const file = `content/archive/${name}.json`;
    const now = new Set(records.map((record) => "slug" in record ? record.slug : record.id));
    const gone = Object.values<{ slug?: string }>(readJson(file)).flatMap(({ slug }) => (slug && !now.has(slug) ? [slug] : []));
    await writeFile(file, `${JSON.stringify(records, null, 1)}\n`);
    console.log(`${name}.json: ${countFields(records)}`);
    if (gone.length) console.log(`  Gone: ${gone.join(", ")}. Say in content/moved.json where their addresses lead now.`);
  }
}

/** Pages of posts that stay out. The last page of four speaks of our own house and not of the saint. The others tell what the lives leave out on purpose, or say in other words. */
const PAGES_LEFT_OUT = [
  "/doflzf3js7c-6-", "/dpvkvxoihhl-10-", "/dreruyddkgf-12-", "/dokvu72dofj-10-",
  "/dxozpiujdtg-14-", "/dwvjpnvjhv5-14-", "/dwvjpnvjhv5-15-", "/dsy9n-pjdlz-3-", "/docw4nhjwfo-10-", "/dwbwugtdk0n-6-", "/dyopyjefueq-11-", "/dwsn2bydbmb-8-"
];

/* ------------------------------------------------------------------ a saint */

/** Pictures in the galleries that show something or somebody other than the saint. They stay out until the team has looked at them. */
const LEFT_OUT = [
  "2020-04-01-14-21-53-749dc63d", "2020-04-04-12-26-52-73bf8586", "2022-01-19-11-51-46-8ad5bd75", "2026-03-24-15-39-30-89cf4427",
  "2024-04-26-12-43-20-de496214", "sweet-baba-bakreswar-temple-ca9bfe04"
];

/**
 * The CMS calls some saints and traditions by another name than this site does in its addresses. content/moved.json says where such an
 * address leads, and that is the name they have here.
 */
export const slugOf = (kind: keyof typeof moved, id: string) => (moved[kind] as Record<string, string | null>)[id] ?? id;

/** Each tradition once, with everybody who belongs to it under either of two names. */
export const asOne = <Tradition extends { id: string; saints: string[] }>(traditions: Tradition[]) =>
  traditions.filter(({ id }) => slugOf("traditions", id) === id).map((tradition) => ({
    ...tradition,
    saints: [...new Set([tradition, ...traditions.filter(({ id }) => slugOf("traditions", id) === tradition.id)].flatMap(({ saints }) => saints))]
  }));

/** Only what nobody meant: spaces at the end of a line, and a second full stop. Three of them are meant. */
export const tidied = (text: string) => text.replace(/[ \t]*\r?\n/g, "\n").replace(/(?<!\.)\.\.(?!\.)/g, ".");

async function describeSaint(saint: FeedSaint, cache: Cache, faces: FaceReport): Promise<z.input<typeof ArchiveSaint>> {
  const page = readSaintPage(await cache.page(`/saints/${saint.id}`));
  // Every page has these. Were they missing, the site would be built differently now, and dates and galleries would get lost without a word.
  if (!page.era || (saint.portrait && !page.images.length)) throw new Error(`/saints/${saint.id} is no longer built the way readSaintPage expects`);
  const summary = saint.about && withoutContacts(tidied(saint.about));
  const onPage = page.images.find(({ url }) => url === saint.portrait?.src);
  const gallery: Picture[] = [];
  for (const image of page.images.filter((other) => other !== onPage && !LEFT_OUT.some((name) => other.url.includes(name)))) {
    const size = await sizeOf(await cache.picture(image.url));
    gallery.push({ src: image.url, ...size, alt: altInGallery(image), kind: "portrait", credit: image.credit, focus: image.focalPoint });
  }
  return {
    slug: slugOf("saints", saint.id),
    name: saint.name,
    sortName: saint.sortName,
    dates: page.era === "Dates in review" ? undefined : saint.dates,
    born: dateOf(page.born, saint.born),
    samadhi: dateOf(page.samadhi, saint.samadhi),
    summary,
    life: page.life && saysMore(page.life, summary) ? withoutContacts(page.life) : undefined,
    portrait: saint.portrait && await describePortrait(saint.portrait, altOfPortrait(onPage?.alt, saint.name), cache, faces),
    gallery,
    places: saint.places.map(({ id, name }) => ({ slug: id, name })),
    traditions: [...new Set(saint.traditions.map((id) => slugOf("traditions", id)))],
    related: saint.related.map(({ id, as = "" }) => ({ slug: slugOf("saints", id), as })),
    sources: page.sources
  };
}

async function describePortrait({ src, focus }: { src: string; focus?: Focus }, alt: string, cache: Cache, faces: FaceReport): Promise<Portrait> {
  const file = await cache.picture(src);
  const size = await sizeOf(file);
  const face = mainFace(faces[src.slice(1)].faces, size, focus);
  const picture: Picture = { src, ...size, alt, kind: "portrait", focus, face: face && [face[0], face[1], face[2], face[3]] };
  return { ...picture, ...await coverOf(file, picture, src) };
}

/** Some accounts end with whom to call at a temple. That is somebody's private number, and has no place in this repository. */
export const withoutContacts = (text: string) =>
  text.split("\n").filter((line) => !/^\W*(?:contact|phone|tel|mobile|whats\s?app|e-?mail)\b[^:\n]*:/i.test(line)).join("\n").replace(/\n{3,}/g, "\n\n").trim();

/** What the museum keeps is for its own staff. A post may tell it, this repository is public and does not. */
export const withoutOurRelics = (text: string) =>
  text.replace(/[^.!?\n]*\brelics?\b[^.!?\n]*(?:Saints of India Museum|@theashram_spn)[^.!?\n]*[.!?][ \t]*/gi, "").replace(/\n{3,}/g, "\n\n").trim();

/** The site prints "Unknown" where it has no date. "ca", a century or "1511/13" say that nobody knows it exactly. */
export function dateOf(given: string | undefined, year: number | undefined): DateOf | undefined {
  // "2021-08-??" is a month somebody knows, "09.05." a day without its year.
  const text = given?.replace(/^(\d{4})-(\d\d)-\?\?$/, (_, y: string, month: string) => `${new Date(Date.UTC(2000, Number(month) - 1)).toLocaleString("en", { month: "long", timeZone: "UTC" })} ${y}`);
  if (!text || /^(?:unknown|n\.?a\.?|still alive)$/i.test(text) || !/\d{3}|century/i.test(text)) return undefined;
  const uncertain = /\b(?:c|ca|circa|about|around|early|late|century)\b|\d'?s\b|\d{4}\/\d\d$/i.test(text);
  return { text, year, uncertain: uncertain || undefined };
}

/** Whether the long account is more than the short one once again. */
export const saysMore = (life: string, summary = "") => !lettersOf(summary).includes(lettersOf(life));
const lettersOf = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Most portraits have only a name for an alt, or a name and "portrait". One that says more is kept. */
export function altOfPortrait(alt: string | undefined, name: string) {
  return alt && alt !== name && !/ portrait$/i.test(alt) && / \p{Ll}/u.test(alt) ? alt : `Portrait of ${name}`;
}

/** The alt is the saint's name even where the picture shows a temple. Then the caption knows better, unless it is only a file's name. */
export function altInGallery({ alt, caption }: PageImage) {
  return caption && !/^\d|\.\w{3,4}$/.test(caption) ? caption : alt;
}

/* ------------------------------------------------------------------ pages */

export type PageImage = { url: string; alt: string; caption?: string; credit?: string; focalPoint?: Focus };

/** What only a saint's own page knows. */
export function readSaintPage(page: string) {
  const html = markupOf(page);
  const facts = new Map([...html.matchAll(/<div class="fact"><strong>(.*?)<\/strong><div class="fact__value">(.*?)<\/div>/g)]
    .map(([, label, value]) => [textOf(label), textOf(value)]));
  const life = /<div class="prose saint-biography-reading__prose">([\s\S]*?)<\/div><\/article>/.exec(html)?.[1];
  const sources = /<ul class="source-list">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? "";
  return {
    era: facts.get("Era"),
    born: facts.get("Birth date"),
    samadhi: facts.get("Samadhi date"),
    life: life && toMarkdown(life),
    sources: [...sources.matchAll(/<li[\s\S]*?<\/li>/g)].map(([item]) => readSource(item)),
    images: readImages(page)
  };
}

function readSource(item: string): Source {
  const href = /<a class="source-list__link" href="([^"]*)"/.exec(item)?.[1];
  const notes = [...item.matchAll(/<p(?: [^>]*)?>([\s\S]*?)<\/p>/g)].map(([, note]) => textOf(note));
  return { title: textOf(/<h3>([\s\S]*?)<\/h3>/.exec(item)?.[1]), href: href && decode(href), note: notes.join("\n") || undefined };
}

/** The markup shows only the first picture. The whole gallery is in the data that Next.js sends along with the page. */
function readImages(page: string): PageImage[] {
  const data = [...page.matchAll(/self\.__next_f\.push\(\[1,("[\s\S]*?")\]\)<\/script>/g)].map((match) => JSON.parse(match[1]) as string).join("");
  const images = /"images":(\[.*?\]),"saintName":/s.exec(data)?.[1] ?? "[]";
  return JSON.parse(images, (_, value: unknown) => value === "$undefined" ? undefined : value) as PageImage[];
}

export function readPlacePage(page: string) {
  const [main = ""] = /<main[\s\S]*<\/main>/.exec(markupOf(page)) ?? [];
  // "West Bengal, India", "Firozabad, Uttar Pradesh, India", "Kumamoto Prefecture, Japan" or only "India".
  const [country, state] = (/ is a reviewed place in (.+) associated with /.exec(textOf(main))?.[1] ?? "").split(", ").toReversed();
  return {
    name: textOf(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(main)?.[1]),
    region: (country === "India" ? state : country) || undefined,
    saints: [...main.matchAll(/href="\/saints\/([a-z0-9-]+)"/g)].map((match) => match[1])
  };
}

/** Turns a biography back into Markdown. Its largest headings become ##, the chapters of a page. Unknown markup leaves its words. */
export function toMarkdown(html: string): string {
  const largest = Math.min(...[...html.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1])));
  return [...html.matchAll(/<(h[1-6]|p|ul|ol|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(([, tag, inside]) => {
    // "1. The bull" as a paragraph of its own stays one. Without the mark it would become a list.
    if (tag === "p") return inlineMarkdown(inside).replace(/^(\d+)(?=[.)] )/, "$1\\").replace(/^(?=[-+#>] )/, "\\");
    if (tag === "blockquote") return toMarkdown(inside).replace(/^/gm, "> ");
    if (tag.startsWith("h")) return `${"#".repeat(Number(tag[1]) - largest + 2)} ${inlineMarkdown(inside.replace(BREAK, " "))}`;
    const items = [...inside.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((match) => inlineMarkdown(match[1]));
    return items.map((item, index) => `${tag === "ul" ? "-" : `${index + 1}.`} ${item}`).join("\n");
  }).join("\n\n");
}

/** Where a poem goes on in the next line. The letter that stands for it meanwhile is one that no text has. */
const BREAK = /<br\s*\/?>/g;

function inlineMarkdown(html: string) {
  return textOf(html
    .replace(/<[^>]+>|[\\*_`[\]]/g, (found) => found.startsWith("<") ? found : `\\${found}`)
    .replace(BREAK, "\uE000")
    .replace(/<(strong|em)>([\s\S]*?)<\/\1>/g, (_, tag: string, words: string) => tag === "em" ? `*${words}*` : `**${words}**`)
    .replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, "[$2]($1)"))
    .replace(/^[ \uE000]+|[ \uE000]+$/g, "").replace(/ ?\uE000 ?/g, "\\\n");
}

/** A page as somebody without scripts sees it. */
const markupOf = (page: string) => page.split("<script>self.__next_f")[0];

/** The words of a piece of HTML, on one line. */
const textOf = (html = "") => decode(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"" };
const decode = (html: string) => html.replace(/&(?:#(x?)([0-9a-f]+)|(\w+));/gi, (entity, x: string, code: string, name: string) => (
  code ? String.fromCodePoint(Number.parseInt(code, x ? 16 : 10)) : ENTITIES[name] ?? entity
));

/* ------------------------------------------------------------------ pictures */

/** How large a picture is when it stands upright. */
async function sizeOf(file: string) {
  const { width, height } = (await sharp(file, { failOn: "none" }).metadata()).autoOrient;
  return { width, height };
}

/** The largest face, preferring the one the editors put the focal point on: mainFace in kiosk/content/build-pack.mts. */
export function mainFace(faces: Face[], { width, height }: { width: number; height: number }, focus = USUAL_FOCUS): Face | undefined {
  const weight = ([x, y, w, h]: Face) => {
    const away = Math.hypot((x - focus.x / 100) * width, (y - focus.y / 100) * height) / (Math.min(width, height) / 2);
    return (w * width * h * height) / (1 + away * away);
  };
  return faces.toSorted((left, right) => weight(right) - weight(left))[0];
}

/**
 * The colour of a saint's cover. The entrance screen reads it from the small round face it carries (Atlas.kt), so the
 * same small picture is made here first, exactly as build-pack.mts makes it and down to the JPEG. Some portraits lie so
 * close to the border between two colours that a shortcut gives them another cover than on the wall.
 */
async function coverOf(file: string, picture: Picture, src: string) {
  const face = await sharp(file, { failOn: "none" }).rotate().extract(faceSquare(picture))
    .resize(200, 200, { fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 0.7 }).flatten({ background: "#efdcbc" })
    .jpeg({ quality: 86, trellisQuantisation: true, overshootDeringing: true, quantisationTable: 3 }).toBuffer();
  const lot = Number.parseInt(createHash("sha1").update(src).digest("hex").slice(0, 4), 16);
  return coverGround(await pickPixels(face), 25, lot);
}

/** Every eighth pixel, as the app picks them. Decoded first: asked for less, sharp shrinks a JPEG while reading it, which mixes pixels. */
export async function pickPixels(face: Buffer) {
  const { data, info } = await sharp(face).raw().toBuffer({ resolveWithObject: true });
  return sharp(data, { raw: info }).resize(25, 25, { kernel: "nearest" }).raw().toBuffer();
}

/**
 * The square around a face: faceBox in build-pack.mts. FRAMINGS.face in lib/design/framing.ts cuts almost the same one,
 * but not to the pixel, which is enough to give three of the 254 portraits another cover than on the wall.
 */
export function faceSquare({ width, height, face, focus = USUAL_FOCUS }: Pick<Picture, "width" | "height" | "face" | "focus">) {
  const size = face ? Math.max(face[2] * width, face[3] * height) : Infinity;
  const [x, y] = face ? [face[0] * width, face[1] * height + size * 0.05] : [(focus.x / 100) * width, (focus.y / 100) * height];
  const wide = Math.min(size * 2.1, width, height);
  const side = Math.floor(wide);
  const inside = (start: number, room: number) => Math.round(Math.min(Math.max(start, 0), room - side));
  return { left: inside(x - wide / 2, width), top: inside(y - wide / 2, height), width: side, height: side };
}

/** The faces in every portrait: known ones from the cache, new ones from the finder, and people's corrections above both. */
function findFaces(portraits: Map<string, string>, given = CACHE): FaceReport {
  const saved = path.join(CACHE, "faces.json");
  const known: FaceReport = { ...readJson(path.join(given, "faces.json")), ...readJson(saved) };
  const unknown = [...portraits].filter(([src]) => !known[src.slice(1)]);
  if (unknown.length) {
    if (process.platform !== "darwin") throw new Error(`${unknown.length} portraits are new, and only a Mac can find the faces in them`);
    const finder = path.join(CACHE, "faces");
    mkdirSync(CACHE, { recursive: true });
    if (!existsSync(finder)) execFileSync("swiftc", ["-O", path.join(KIOSK, "faces.swift"), "-o", finder]);
    const found = JSON.parse(String(execFileSync(finder, [""], { input: unknown.map(([, file]) => file.slice(1)).join("\n"), maxBuffer: 2 ** 26 }))) as FaceReport;
    for (const [src, file] of unknown) known[src.slice(1)] = found[file.slice(1)] ?? { faces: [] };
    writeFileSync(saved, JSON.stringify(known));
  }
  const corrections: Record<string, { face: Face }> = readJson(path.join(KIOSK, "face-corrections.json"));
  for (const [src, { face }] of Object.entries(corrections)) known[src.slice(1)] = { faces: [face] };
  return known;
}

/* ------------------------------------------------------------------ files */

type Cache = ReturnType<typeof openCache>;

/** Finds a file of the site on this computer, or fetches it. */
function openCache(given?: string) {
  const here = (file: string, hours = Infinity) => {
    const theirs = given && path.join(given, file), ours = path.join(CACHE, file);
    if (theirs && existsSync(theirs)) return theirs;
    return existsSync(ours) && Date.now() - statSync(ours).mtimeMs < hours * 3_600_000 ? ours : undefined;
  };
  const find = async (address: string, file: string, hours = Infinity, fetched = fetchFile) => {
    const known = here(file, hours), ours = path.join(CACHE, file);
    if (known) return known;
    const content = await fetched(address);
    await mkdir(path.dirname(ours), { recursive: true });
    await writeFile(`${ours}.part`, content);
    await rename(`${ours}.part`, ours);
    return ours;
  };
  const fileOf = (address: string) => `pages/${address.slice(1).replace(/[^a-z0-9]+/g, "_")}.html`;
  return {
    page: async (address: string) => readFile(await find(address, fileOf(address), 1, fetchPage), "utf8"),
    /** The first of the two visits. */
    wake: (addresses: string[]) => fourAtOnce(addresses.filter((address) => !here(fileOf(address), 1)), fetchPage),
    /** Never fetched twice, because a picture that changes gets a new address. */
    picture: (address: string) => find(address, `files${address}`)
  };
}

async function fetchFeed() {
  const ask = async () => JSON.parse(String(await fetchFile("/api/kiosk/content"))) as Feed;
  for (let feed = await ask(), next: Feed; ; feed = next) {
    await pause(5000);
    next = await ask();
    if (next.version === feed.version) return next;
  }
}

async function fetchFile(address: string) {
  const response = await fetch(new URL(address, SITE), { headers: { "User-Agent": "hindu-saints-web-builder" } });
  if (!response.ok) throw new Error(`${address} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** A page of the app with the CMS. Once this site answers for the same address, they lie below /archive there (docs/going-live.md). */
let below: Promise<string> | undefined;
async function fetchPage(address: string) {
  below ??= fetch(new URL("/archive/map", SITE), { method: "HEAD", headers: { "User-Agent": "hindu-saints-web-builder" } }).then(({ ok }) => (ok ? "/archive" : ""));
  return fetchFile(`${await below}${address}`);
}

/** Like Promise.all, but easy on the site. */
async function fourAtOnce<Item, Result>(items: Item[], work: (item: Item) => Promise<Result>) {
  const results: Result[] = [];
  const queue = items.entries();
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (const [index, item] of queue) results[index] = await work(item);
  }));
  return results;
}

function check<T extends z.ZodType>(name: string, shape: T, records: Array<z.input<T>>): Array<z.output<T>> {
  const result = z.array(shape).safeParse(records);
  if (!result.success) throw new Error(`${name} do not fit lib/library/schema.ts:\n${z.prettifyError(result.error)}`);
  return result.data;
}

/** "slug 254, name 254, dates 203 …": how many records have something in each field. */
function countFields(records: object[]) {
  const filled = records.flatMap((record) => Object.entries(record)).filter(([, value]) => Array.isArray(value) ? value.length : value !== undefined);
  const fields = [...new Set(filled.map(([field]) => field))];
  return fields.map((field) => `${field} ${filled.filter(([other]) => other === field).length}`).join(", ");
}

const readJson = (file: string) => existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const compare = (left: string, right: string) => left.localeCompare(right, "en", { sensitivity: "base" });
const byName = (left: { name: string; slug: string }, right: { name: string; slug: string }) => compare(left.name, right.name) || compare(left.slug, right.slug);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await pull();
