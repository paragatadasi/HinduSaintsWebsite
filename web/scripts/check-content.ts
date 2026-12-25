/**
 * Checks everything in content/: each file against its schema, each link and slug against what exists, and each picture
 * against the file on disk. `npm run content:check`
 */
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { readShelves } from "../lib/library/files";

const problems: string[] = [];
const { archive, editorial, art } = readShelves();

const slugs = <T extends { slug: string }>(...lists: T[][]) => new Set(lists.flat().map((record) => record.slug));
const saints = slugs<{ slug: string }>(archive.saints, editorial.saints);
const places = slugs<{ slug: string }>(archive.places, editorial.places);
const traditions = slugs<{ slug: string }>(archive.traditions, editorial.traditions);
const published = slugs(archive.saints);
const withoutPage = slugs(editorial.saints.filter((note) => !note.page));

const addresses = new Set([
  "/", "/stories", "/journal", "/saints", "/timeline", "/traditions", "/map", "/experiences", "/journey", "/about", "/search", "/lives-intertwined",
  "/experiences/constellation", "/experiences/lotus-pond", "/encounter",
  ...[...saints].filter((slug) => !withoutPage.has(slug)).flatMap((slug) => [`/saints/${slug}`, `/sit/${slug}`]),
  ...[...places].map((slug) => `/places/${slug}`),
  ...[...traditions].map((slug) => `/traditions/${slug}`),
  ...editorial.stories.map(({ slug }) => `/stories/${slug}`),
  ...editorial.collections.map(({ slug }) => `/collections/${slug}`),
  ...editorial.journal.map(({ slug }) => `/journal/${slug}`),
  ...editorial.pilgrimages.map(({ slug }) => `/experiences/${slug}`)
]);

const known = (file: string, list: string[] | undefined, shelf: Set<string>, what: string) => {
  for (const slug of list ?? []) if (!shelf.has(slug)) problems.push(`${file}: no ${what} "${slug}"`);
};
const people = (file: string, record: { saints?: string[]; places?: string[]; traditions?: string[] }) => {
  known(file, record.saints, saints, "saint");
  known(file, record.places, places, "place");
  known(file, record.traditions, traditions, "tradition");
};
const picture = (file: string, ...sources: Array<string | undefined>) => {
  for (const src of sources) if (src && !art[src]) problems.push(`${file}: ${src} is not described in art.json`);
};
const linked = (file: string, list: string[]) => {
  for (const address of list) if (!addresses.has(address.split(/[?#]/)[0])) problems.push(`${file}: nothing lives at ${address}`);
};
/** Whom to call at a temple is somebody's private number. */
const contacts = (file: string, words = "") => {
  if (/\b(?:phone|contact person|mobile|whats\s?app|e-?mail)\s*(?:no\.?|number)?\s*:|[\w.+-]+@[\w-]+\.\w{2,}/i.test(words)) problems.push(`${file}: private contact details`);
};
const text = (file: string, body: string) => {
  contacts(file, body);
  linked(file, [...body.matchAll(/(?<!!)\[[^\]]*\]\((\/[^)\s]*)\)/g)].map((match) => match[1]));
  known(file, [...body.matchAll(/!\[[^\]]*\]\(saint:([^)\s]+)\)/g)].map((match) => match[1]), saints, "saint");
  picture(file, ...[...body.matchAll(/!\[[^\]]*\]\((\/art\/[^)\s]+)\)/g)].map((match) => match[1]));
  if (/<\/?[a-z][^>]*>/i.test(body)) problems.push(`${file}: HTML in the text. Use Markdown`);
  if (/\[[^\]]*~[^\]]*\]/.test(body) || /^[#>@%][^#>\s]/m.test(body)) problems.push(`${file}: markup of the design study is left in the text`);
};

for (const saint of archive.saints) {
  contacts(`archive/saints ${saint.slug}`, `${saint.summary}\n${saint.life}`);
  known(`archive/saints ${saint.slug}`, saint.traditions, traditions, "tradition");
  known(`archive/saints ${saint.slug}`, saint.places.map(({ slug }) => slug), places, "place");
  known(`archive/saints ${saint.slug}`, saint.related.map(({ slug }) => slug), saints, "saint");
}
for (const post of archive.posts) known(`archive/posts ${post.id}`, post.saints, published, "saint");
for (const note of editorial.saints) {
  const file = `editorial/saints/${note.slug}.md`;
  if (!published.has(note.slug) && !note.name) problems.push(`${file}: the archive has no such saint, so the note needs a name`);
  people(file, note); picture(file, note.portrait); text(file, note.body);
}
for (const [folder, notes] of [["stories", editorial.stories], ["collections", editorial.collections], ["journal", editorial.journal], ["places", editorial.places], ["traditions", editorial.traditions], ["pilgrimages", editorial.pilgrimages]] as const) {
  for (const note of notes) {
    const file = `editorial/${folder}/${note.slug}`;
    people(file, note); picture(file, note.picture, "banner" in note ? note.banner : undefined); text(file, note.body);
    if ("echoes" in note) linked(file, note.echoes);
    if ("readings" in note) linked(file, note.readings);
    if ("stories" in note) known(file, note.stories, slugs(editorial.stories), "story");
    if ("film" in note && note.film?.src.startsWith("/") && !existsSync(path.join("public", note.film.src))) problems.push(`${file}: public${note.film.src} is missing`);
    if ("stops" in note) for (const stop of note.stops) { people(`${file}/${stop.slug}`, stop); picture(`${file}/${stop.slug}`, stop.picture); linked(`${file}/${stop.slug}`, stop.echoes); text(`${file}/${stop.slug}`, stop.body); }
  }
}
for (const relation of editorial.relations) known(`editorial/relations ${relation.between.join(" – ")}`, relation.between, saints, "saint");
for (const circle of editorial.circles) known(`editorial/circles ${circle.slug}`, circle.saints, saints, "saint");

await Promise.all(Object.entries(art).map(async ([src, { width, height, alt, kind }]) => {
  const file = path.join("public", src);
  if (!existsSync(file)) return problems.push(`art.json: public${src} is missing`);
  if (!src.endsWith(".svg")) {
    const real = await sharp(file).metadata();
    if (real.width !== width || real.height !== height) problems.push(`art.json: ${src} is ${real.width} × ${real.height}, not ${width} × ${height}`);
  }
  if (!alt && (kind === "photograph" || kind === "portrait")) problems.push(`art.json: ${src} shows a person and needs alt`);
}));

const count = Object.entries({ ...editorial, art: Object.keys(art) }).map(([name, list]) => `${list.length} ${name}`).join(", ");
console.log(`Archive: ${archive.saints.length} saints, ${archive.places.length} places, ${archive.traditions.length} traditions, ${archive.posts.length} posts\nEditorial: ${count}`);
if (problems.length) {
  console.error(`\n${problems.length} to fix:\n${problems.slice(0, 80).map((problem) => `  ${problem}`).join("\n")}`);
  process.exitCode = 1;
}
