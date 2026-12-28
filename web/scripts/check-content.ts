/**
 * Checks everything in content/: each file against its schema, each link and slug against what exists, and each picture
 * against the file on disk. `npm run content:check`
 */
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import moved from "../content/moved.json";
import { chaptersOf } from "../lib/design/anchors";
import { choices } from "../lib/design/choices";
import { fillsPoster } from "../lib/design/framing";
import { buildLibrary } from "../lib/library/build";
import { readShelves } from "../lib/library/files";
import { isLarge, LEAST } from "../lib/library/sitting";
import { portraitsIn } from "../lib/library/text";
import { fits, fitsBelow } from "../lib/library/wording";
import { toName } from "../lib/sources";

type Status = "draft" | "published";
/** Stands in until the poster of a draft is painted. */
const BLANK = "/art/posters/blank.webp";

const problems: string[] = [];
/** Not a mistake, but worth knowing: these links appear once the page they lead to is approved as well (build.ts). */
const waiting: string[] = [];
const { archive, editorial, art, namesakes, wording } = readShelves();

const slugs = <T extends { slug: string }>(...lists: T[][]) => new Set(lists.flat().map((record) => record.slug));
const saints = slugs<{ slug: string }>(archive.saints, editorial.saints, editorial.saintDrafts);
const places = slugs<{ slug: string }>(archive.places, editorial.places);
const traditions = slugs<{ slug: string }>(archive.traditions, editorial.traditions);
const published = slugs(archive.saints);

/** Words that say where they are from, apart from our own posts. Those that wait for an editor are only on the preview. */
const sourced = ({ words = [] }: (typeof editorial.saints)[number], stage: "preview" | "live") => words.some(({ status, source }) => (stage === "preview" || status !== "draft") && toName(source)?.href);

/** Everything with a page of its own, on the preview or on the live site. */
function addressesOn(stage: "preview" | "live") {
  const shown = <T extends { status: Status }>(notes: T[]) => notes.filter(({ status }) => stage === "preview" || status === "published");
  // On the preview, a life that nobody has approved yet takes the place of the note before it.
  const notes = new Map([...shown(editorial.saints), ...(stage === "preview" ? editorial.saintDrafts : [])].map((note) => [note.slug, note]));
  return new Set([
    "/", "/stories", "/journal", "/saints", "/timeline", "/traditions", "/map", "/experiences", "/about", "/search", "/lives-intertwined",
    ...(choices.journey ? ["/journey"] : []), "/experiences/constellation", "/experiences/lotus-pond", "/encounter",
    ...[...new Set([...published, ...notes.keys()])].filter((slug) => notes.get(slug)?.page !== false).map((slug) => `/saints/${slug}`),
    ...[...notes.values()].filter((note) => note.photograph && sourced(note, stage)).map(({ slug }) => `/sit/${slug}`),
    ...[...slugs<{ slug: string }>(archive.places, shown(editorial.places))].map((slug) => `/places/${slug}`),
    ...[...slugs<{ slug: string }>(archive.traditions, shown(editorial.traditions))].map((slug) => `/traditions/${slug}`),
    ...shown(editorial.stories).map(({ slug }) => `/stories/${slug}`),
    ...shown(editorial.collections).map(({ slug }) => `/collections/${slug}`),
    ...shown(editorial.journal).map(({ slug }) => `/journal/${slug}`),
    ...shown(editorial.pilgrimages).map(({ slug }) => `/experiences/${slug}`)
  ]);
}
const addresses = { draft: addressesOn("preview"), published: addressesOn("live") };

for (const [kind, list] of Object.entries(moved)) {
  for (const [old, now] of Object.entries(list)) {
    if (now && !addresses.published.has(`/${kind}/${now}`)) problems.push(`moved.json: /${kind}/${old} leads to /${kind}/${now}, and nothing lives there`);
    if (addresses.draft.has(`/${kind}/${old}`)) problems.push(`moved.json: /${kind}/${old} has a page again, and nobody can open it`);
  }
}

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
/** `status` is that of the text the links stand in. */
const linked = (file: string, list: string[], status: Status = "draft") => {
  for (const link of list) {
    const address = link.split(/[?#]/)[0];
    if (!addresses.draft.has(address)) problems.push(`${file}: nothing lives at ${link}`);
    else if (!addresses[status].has(address)) waiting.push(`${file} to ${link}`);
  }
};
/** Whom to call at a temple is somebody's private number. */
const contacts = (file: string, words = "") => {
  if (/\b(?:phone|contact person|mobile|whats\s?app|e-?mail)\s*(?:no\.?|number)?\s*:|[\w.+-]+@[\w-]+\.\w{2,}/i.test(words)) problems.push(`${file}: private contact details`);
};
const text = (file: string, body: string, status: Status) => {
  contacts(file, body);
  linked(file, [...body.matchAll(/(?<!!)\[[^\]]*\]\((\/[^)\s]*)\)/g)].map((match) => match[1]), status);
  known(file, portraitsIn(body).map(({ slug }) => slug), saints, "saint");
  picture(file, ...portraitsIn(body).map((portrait) => portrait.picture), ...[...body.matchAll(/!\[[^\]]*\]\((\/art\/[^)\s]+)\)/g)].map((match) => match[1]));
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
for (const note of [...editorial.saints, ...editorial.saintDrafts]) {
  const isNext = editorial.saintDrafts.includes(note), file = `editorial/saints/${note.slug}${isNext ? ".draft" : ""}.md`;
  if (isNext && note.status !== "draft") problems.push(`${file}: is approved, so it belongs in ${note.slug}.md`);
  if (!published.has(note.slug) && !note.name) problems.push(`${file}: the archive has no such saint, so the note needs a name`);
  people(file, note); picture(file, note.portrait); text(file, note.body, note.status);
  if (note.photograph) {
    // The same rule as in lib/library/sitting.ts. The page would only be missing, and here somebody is told why.
    const own = note.photograph === "portrait" ? note.portrait : note.photograph, seen = own ? art[own] : archive.saints.find(({ slug }) => slug === note.slug)?.portrait;
    picture(file, own);
    if (!seen || !["photograph", "portrait"].includes(seen.kind) || !isLarge(seen)) problems.push(`${file}: to sit with somebody takes a photograph with ${LEAST} pixels on its shorter side, and this is ${seen ? `a ${seen.kind} of ${seen.width} × ${seen.height}` : "none"}`);
    if (!sourced(note, "preview")) problems.push(`${file}: has a photograph to sit with, but no words with a source that is not one of our posts`);
  }
  known(`${file}: moments`, note.moments.map(({ place }) => place), places, "place");
  known(`${file}: moments`, note.moments.flatMap(({ chapters }) => chapters), new Set(chaptersOf(note.body || archive.saints.find(({ slug }) => slug === note.slug)?.life || "").map(({ title }) => title)), "chapter");
}
for (const [folder, notes] of [["stories", editorial.stories], ["collections", editorial.collections], ["journal", editorial.journal], ["places", editorial.places], ["traditions", editorial.traditions], ["pilgrimages", editorial.pilgrimages]] as const) {
  for (const note of notes) {
    const file = `editorial/${folder}/${note.slug}`;
    people(file, note); picture(file, note.picture); text(file, note.body, note.status);
    if ("echoes" in note) linked(file, note.echoes);
    if ("insteadOf" in note) known(file, note.insteadOf, traditions, "tradition");
    if ("essays" in note) known(file, note.essays, slugs(editorial.journal), "essay");
    if ("pilgrimage" in note && note.pilgrimage) known(file, [note.pilgrimage], slugs(editorial.pilgrimages), "pilgrimage");
    if ("stories" in note) known(file, note.stories, slugs(editorial.stories), "story");
    if ("film" in note && note.film) {
      picture(file, note.film.still);
      // The films of the archive are files of the live website.
      for (const src of [note.film.src, note.film.captions]) if (src?.startsWith("/films/") && !existsSync(path.join("public", src))) problems.push(`${file}: public${src} is missing`);
    }
    if (note.status === "published" && note.picture === BLANK) problems.push(`${file}: is published, but its poster is not painted yet`);
    if ("stops" in note) for (const stop of note.stops) { people(`${file}/${stop.slug}`, stop); known(`${file}/${stop.slug}`, stop.at ? [stop.at] : [], places, "place"); picture(`${file}/${stop.slug}`, stop.picture); linked(`${file}/${stop.slug}`, stop.echoes); text(`${file}/${stop.slug}`, stop.body, note.status); }
  }
}
linked("namesakes.json", Object.keys(namesakes));
for (const [address, others] of Object.entries(namesakes)) known(`namesakes.json ${address}`, Object.keys(others), saints, "saint");
for (const change of wording) {
  if ("name" in change) {
    for (const other of change.not) if (![archive.saints, archive.posts].some((records) => JSON.stringify(records).includes(other))) problems.push(`editorial/wording ${change.name}: is out of date. No text of the archive says “${other}” any more. Take it out`);
    continue;
  }
  if ("post" in change) {
    const file = `editorial/wording ${change.post}`, post = archive.posts.find(({ id }) => id === change.post);
    contacts(file, change.to);
    if (!post || !fitsBelow(post, change)) problems.push(`${file}: is out of date. No post of the archive says “${change.from.trim().slice(0, 60)}” exactly once in its caption. Take the entry out, or write it anew`);
    continue;
  }
  const file = `editorial/wording ${change.saint}`, saint = archive.saints.find(({ slug }) => slug === change.saint);
  known(file, [change.saint], published, "published saint"); contacts(file, change.to);
  if (saint && !fits(saint, change)) problems.push(`${file}: is out of date. The ${change.in} on hindusaints.org no longer says “${change.from.trim().slice(0, 60)}”, or says it twice, so the site shows it as it is. Take the entry out, or write it anew`);
}
for (const relation of editorial.relations) known(`editorial/relations ${relation.between.join(" – ")}`, relation.between, saints, "saint");
for (const { slug, heart, major, saints: members } of editorial.circles) {
  known(`editorial/circles ${slug}`, members, saints, "saint");
  // Both stand in the address of the sky.
  if (saints.has(slug)) problems.push(`editorial/circles ${slug}: a saint has the same slug`);
  if (heart && !members.includes(heart)) problems.push(`editorial/circles ${slug}: ${heart} is not one of its saints`);
  if (heart && editorial.circles.some((other) => other.slug !== slug && other.heart === heart)) problems.push(`editorial/circles ${slug}: ${heart} already stands for another circle`);
  if (major && !heart) problems.push(`editorial/circles ${slug}: nobody can be seen first without a heart`);
}

const texts = slugs<{ slug: string }>(editorial.stories, editorial.journal), echoed = editorial.echoes.flatMap(({ between }) => between);
for (const [index, { between }] of editorial.echoes.entries()) {
  const file = `editorial/echoes ${between.join(" – ")}`;
  known(file, between, texts, "story or essay");
  if (between[0] === between[1]) problems.push(`${file}: a text cannot echo itself`);
  else if (editorial.echoes.slice(0, index).some((echo) => between.every((slug) => echo.between.includes(slug)))) problems.push(`${file}: the two are there already`);
}
for (const slug of new Set(echoed)) {
  const count = echoed.filter((other) => other === slug).length;
  if (count > 3) problems.push(`editorial/echoes ${slug}: has ${count} echoes, and three are enough`);
  if (editorial.stories.some((story) => story.slug === slug) && editorial.journal.some((essay) => essay.slug === slug)) problems.push(`editorial/echoes ${slug}: is a story and an essay, and nobody knows which one is meant`);
}

/** Whether something runs off the left edge of a poster: there, the ground is not as even as at the foot, where the title stands. */
async function runsOff(file: string) {
  const [wide, high] = [240, 360];
  const pixels = await sharp(file).resize(wide, high, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const at = (x: number, y: number) => pixels.subarray((y * wide + x) * 3, (y * wide + x + 1) * 3);
  const ground = at(wide / 2, high - 10);
  return Array.from({ length: high }, (_, y) => at(0, y)).some((edge) => edge.some((value, channel) => Math.abs(value - ground[channel]) > 16));
}

await Promise.all(Object.entries(art).map(async ([src, { width, height, alt, kind, bleeds = false }]) => {
  const file = path.join("public", src);
  if (!existsSync(file)) return problems.push(`art.json: public${src} is missing`);
  if (!src.endsWith(".svg")) {
    const real = await sharp(file).metadata();
    if (real.width !== width || real.height !== height) problems.push(`art.json: ${src} is ${real.width} × ${real.height}, not ${width} × ${height}`);
    if (src.startsWith("/art/posters/") && fillsPoster(real) && bleeds !== await runsOff(file)) problems.push(`art.json: ${src} ${bleeds ? "does not run off its left edge and needs no" : "runs off its left edge and needs"} "bleeds": true`);
  }
  if (!alt && (kind === "photograph" || kind === "portrait")) problems.push(`art.json: ${src} shows a person and needs alt`);
}));
const pulled = JSON.stringify([archive.saints, archive.posts]);
for (const [src, { replaces }] of Object.entries(art)) if (replaces && !pulled.includes(replaces)) problems.push(`art.json: ${src} stands for ${replaces}, which the archive no longer has`);

// Only the finished library knows whether a circle is complete, and it cannot be built from files with mistakes.
if (!problems.length) {
  const [live, preview] = [false, true].map((drafts) => new Set(buildLibrary(drafts).circles.map(({ slug }) => slug)));
  for (const { slug, status } of editorial.circles) {
    if (!preview.has(slug)) problems.push(`editorial/circles ${slug}: somebody in it is not connected with anybody else in it`);
    else if (status === "published" && !live.has(slug)) problems.push(`editorial/circles ${slug}: is published, but does not appear before everybody in it has a published relation with somebody else in it`);
  }
}

const count = Object.entries({ ...editorial, wording, art: Object.keys(art) }).map(([name, list]) => `${list.length} ${name}`).join(", ");
console.log(`Archive: ${archive.saints.length} saints, ${archive.places.length} places, ${archive.traditions.length} traditions, ${archive.posts.length} posts\nEditorial: ${count}`);
if (waiting.length) console.log(`\n${waiting.length} links stand as plain words on the live stage, because they lead to a draft:\n${waiting.map((link) => `  ${link}`).join("\n")}`);
if (problems.length) {
  console.error(`\n${problems.length} to fix:\n${problems.slice(0, 80).map((problem) => `  ${problem}`).join("\n")}`);
  process.exitCode = 1;
}
