/**
 * The library answers every question a page may ask. What comes back is ready to show (records.ts): drafts are gone on
 * the live stage, every link leads somewhere, and what is not known is simply absent.
 *
 * Today the records are files. All questions are asynchronous, so a database can answer them later without a change to
 * any page.
 */
import "server-only";
import type { Route } from "next";
import { buildLibrary, gatheringOf, profileOf, type Library } from "./build";
import { EXPERIENCES, type Experience } from "./experiences";
import { contentVersion } from "./files";
import { layOut } from "@/lib/design/fan";
import { plain } from "@/lib/design/titles";
import type { Circle, Collection, Essay, Line, Name, Picture, Pilgrimage, Relation, Saint, Story } from "./records";
import type { Portrait } from "./schema";
import { find, prepare, type Findable } from "./search";
import { plainText } from "./text";

export type * from "./records";
export type { Experience };

/** Everybody the published archive holds, and on the preview stage everybody the drafts add, in the order of the alphabet. */
export const getSaints = async () => [...library().saints.values()].filter((saint) => saint.href);
export const getSaint = async (slug: string) => profileOf(library(), slug);

/** Some saints in the order asked for. Whoever cannot be shown is left out. */
export const pickSaints = async (slugs: readonly string[]) => slugs.flatMap((slug) => library().saints.get(slug) ?? []);

/** Who greets people: six beside an empty search, and seven around the front of the fan. The last names step in while others are still drafts. */
export const getGreeting = async (most = 6) => (await pickSaints(GREETING)).slice(0, most);
const GREETING = ["sri-shirdi-sai-baba", "sri-sarada-devi", "sri-gondavalekar-maharaj", "sri-swami-vivekananda", "sri-paramahansa-ramakrishna-2", "sri-anandamoyi-ma", "sri-neem-karoli-baba", "sri-ramana-maharishi"];

/** Everybody for the fan on Home and Saints (lib/design/fan.ts), with no more than a cover needs: there are hundreds of them. */
export const getFan = async () => layOut(await getGreeting(7), await getSaints()).map(({ slug, name, href, ground, dates, portrait }) => ({ slug, name, href: href!, ground, dates, portrait: portrait && forCover(portrait) }));
const bare = ({ src, width, height, kind, face, focus }: Picture): Picture => ({ src, width, height, alt: "", kind, ...(face ? { face } : { focus }) });
const forCover = (portrait: Portrait): Portrait => ({ ...bare(portrait), ground: portrait.ground, toned: portrait.toned });

export const getStories = async () => [...library().stories.values()];
export const getStory = async (slug: string) => library().stories.get(slug);
export const getEssays = async () => [...library().essays.values()];
export const getEssay = async (slug: string) => library().essays.get(slug);
export const getCollections = async () => [...library().collections.values()];
export const getCollection = async (slug: string) => library().collections.get(slug);

export const getPlaces = async () => [...library().places.values()];
export const getPlace = async (slug: string) => library().places.get(slug);
export const getTraditions = async () => [...library().traditions.values()];
export const getTradition = async (slug: string) => library().traditions.get(slug);
/** A place or a tradition with everything that belongs to it. */
export const getGathering = async (kind: "places" | "traditions", slug: string) => gatheringOf(library(), kind, slug);

export const getPilgrimages = async () => [...library().pilgrimages.values()];
export const getPilgrimage = async (slug: string) => library().pilgrimages.get(slug);

/** What can be entered: the published pilgrimages, the constellation and the pond, in the order of a day. */
export async function getExperiences(): Promise<Experience[]> {
  const { pilgrimages, art } = library();
  return EXPERIENCES.filter(({ slug, pilgrimage }) => !pilgrimage || pilgrimages.has(slug)).map((experience) => ({
    ...experience,
    href: `/experiences/${experience.slug}` as Route,
    print: art(experience.print),
    arch: experience.arch ? art(experience.arch) : undefined
  }));
}

/** Who is connected with whom. */
export const getNetwork = async (): Promise<{ saints: Saint[]; relations: Relation[]; circles: Circle[] }> => {
  const { saints, relations, circles } = library();
  const connected = new Set(relations.flatMap(({ between }) => between));
  return { saints: [...saints.values()].filter(({ slug }) => connected.has(slug)), relations, circles };
};

/** Any records as quiet lines, for the end of a text. Whoever has no page is left out. */
export const getLines = async (records: Array<{ href?: string }>): Promise<Line[]> => records.flatMap(({ href }) => (href ? (library().lines.get(href) ?? []) : []));

/** The post of ours that the page at this address grew out of, if there is one (posts.ts). */
export const getPost = async (href: string) => library().posts.get(href);

/** The address of every record that has a page. */
export const getAddresses = async () => [...library().lines.keys()];

/** Whatever holds the words somebody asks for, best first. `excerpt` shows the place when they stand only in a text. */
export async function searchLibrary(question: string): Promise<Array<Line & { excerpt?: string }>> {
  return find(library().index, question, Infinity).map(({ line, excerpt }) => ({ ...line, excerpt }));
}

/** All that the search in the header can find, in the order of `searchLibrary`, so both name the same record first. With `faces` the small pictures, too. */
export async function getNames({ faces }: { faces: boolean }): Promise<Name[]> {
  // What says nothing new is left out: this goes to phones.
  const more = (words: string[] = [], title = "") => { const own = [...new Set(words)].filter((word) => word && word !== title); return own.length ? own : undefined; };
  return library().index.map(({ item: { title, names, about, line: { href, over, ground, portrait, picture } } }) => ({
    title, names: more(names, title), about: more(about), href, over,
    ...(faces && { ground, portrait: portrait && forCover(portrait), picture: picture && bare(picture) })
  }));
}

/** A picture from public/art, for a scene that belongs to a page and not to a record. */
export async function getArt(path: `/art/${string}`): Promise<Picture> {
  return library().art(path);
}

let built: { version: number; library: Library & { index: ReturnType<typeof indexOf> } } | undefined;

/** Files are read once. While somebody writes (`npm run dev`), a changed file is read again. */
function library() {
  const version = process.env.NODE_ENV === "development" ? contentVersion() : 0;
  if (built?.version !== version) {
    const records = buildLibrary();
    built = { version, library: { ...records, index: indexOf(records) } };
  }
  return built.library;
}

/** A heading ends like a sentence, or it would run into the words below it. */
const wordsIn = (texts: Array<string | undefined>) => plainText(texts.join("\n").replace(/^#+ .*(?<![.?!])$/gm, "$&."));

/** Of two that answer a question equally well, the one that stands further up here is shown first. */
function indexOf({ lines, saints, records, notes, stories, essays, collections, pilgrimages, places, traditions, relations, art }: Library) {
  type Entry = Findable & { line: Line };
  const names = (named: Array<{ name: string }>) => named.map(({ name }) => name);
  const add = (href: string | undefined, more: Pick<Findable, "names" | "about" | "text">): Entry[] => {
    const line = href && lines.get(href);
    return line ? [{ title: plain(line.title), line, ...more }] : [];
  };
  const read = (reading: Story | Essay | Collection | Pilgrimage) => add(reading.href, {
    // On Home and on Experiences a pilgrimage has a second name.
    names: EXPERIENCES.filter(({ slug }) => reading.href === `/experiences/${slug}`).map(({ name }) => name),
    about: [...names(reading.saints), ...names(reading.places), ...names(reading.traditions)],
    text: wordsIn([reading.text.markdown, ...("stops" in reading ? reading.stops.map((stop) => `${plain(stop.title)}. ${stop.text.markdown}`) : [])])
  });
  // Whoever is connected with most others is most likely the one somebody means, and so is a place with many saints.
  const ties = new Map<string, number>();
  for (const slug of relations.flatMap(({ between }) => between)) ties.set(slug, (ties.get(slug) ?? 0) + 1);
  const people = [...saints.values()].toSorted((one, other) => (ties.get(other.slug) ?? 0) - (ties.get(one.slug) ?? 0));
  return prepare([
    ...people.flatMap((saint) => add(saint.href, {
      names: [saint.shortName, ...saint.alsoKnownAs],
      about: [...names(saint.places), ...names(saint.traditions)],
      text: wordsIn([notes.get(saint.slug)?.body, records.get(saint.slug)?.life ?? saint.summary])
    })),
    ...[...collections.values()].flatMap(read),
    ...[...stories.values(), ...essays.values(), ...pilgrimages.values()].flatMap(read),
    ...EXPERIENCES.filter(({ pilgrimage }) => !pilgrimage).map(({ slug, title, name, lines: words, print }): Entry => (
      { title: plain(title), names: [name], text: words, line: { href: `/experiences/${slug}` as Route, title, over: "Experience", ground: "night", picture: art(print) } }
    )),
    ...[...places.values()].toSorted((one, other) => other.saints.length - one.saints.length).flatMap((place) => add(place.href, { about: [place.region ?? "", ...names(place.saints)], text: place.summary })),
    ...[...traditions.values()].flatMap((tradition) => add(tradition.href, { about: names(tradition.saints), text: tradition.summary }))
  ]);
}
