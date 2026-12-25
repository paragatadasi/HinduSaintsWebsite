/**
 * The library answers every question a page may ask. What comes back is ready to show (records.ts): drafts are gone on
 * the live stage, every link leads somewhere, and what is not known is simply absent.
 *
 * Today the records are files. All questions are asynchronous, so a database can answer them later without a change to
 * any page.
 */
import "server-only";
import type { Route } from "next";
import { buildLibrary, profileOf, type Library } from "./build";
import { EXPERIENCES, type Experience } from "./experiences";
import { contentVersion } from "./files";
import { plain } from "@/lib/design/titles";
import type { Circle, Line, Picture, Reading, Relation, Saint } from "./records";
import { find, prepare, type Findable } from "./search";
import { plainText } from "./text";

export type * from "./records";
export type { Experience };

/** Everybody the published archive holds, and on the preview stage everybody the drafts add, in the order of the alphabet. */
export const getSaints = async () => [...library().saints.values()].filter((saint) => saint.href);
export const getSaint = async (slug: string) => profileOf(library(), slug);

/** Some saints in the order asked for. Whoever cannot be shown is left out. */
export const pickSaints = async (slugs: readonly string[]) => slugs.flatMap((slug) => library().saints.get(slug) ?? []);

/** The six in the fan on Home and Saints. The last names step in while others are still drafts. */
export const getGreeting = async () => (await pickSaints(GREETING)).slice(0, 6);
const GREETING = ["sri-shirdi-sai-baba", "sri-sarada-devi", "sri-swami-vivekananda", "sri-gondavalekar-maharaj", "sri-paramahansa-ramakrishna-2", "sri-anandamoyi-ma", "sri-ramana-maharishi", "sri-neem-karoli-baba"];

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

export const getPilgrimages = async () => [...library().pilgrimages.values()];
export const getPilgrimage = async (slug: string) => library().pilgrimages.get(slug);

/** What can be entered: the published pilgrimages, the constellation and the pond, in the order of a day. */
export async function getExperiences(): Promise<Experience[]> {
  const { pilgrimages, art } = library();
  return EXPERIENCES.filter(({ slug, pilgrimage }) => !pilgrimage || pilgrimages.has(slug)).map((experience) => ({
    ...experience,
    href: `/experiences/${experience.slug}` as Route,
    scene: art(experience.scene),
    print: art(experience.print),
    arch: art(experience.arch)
  }));
}

/** Who is connected with whom. */
export const getNetwork = async (): Promise<{ saints: Saint[]; relations: Relation[]; circles: Circle[] }> => {
  const { saints, relations, circles } = library();
  const connected = new Set(relations.flatMap(({ between }) => between));
  return { saints: [...saints.values()].filter(({ slug }) => connected.has(slug)), relations, circles };
};

/** Every reading that names a saint, a place or a tradition, stories first. */
export async function getReadingsAbout(what: "saints" | "places" | "traditions", slug: string): Promise<Reading[]> {
  const { stories, collections, essays } = library();
  return [...stories.values(), ...essays.values(), ...collections.values()].filter((reading) => (reading[what] as Array<{ slug: string }>).some((record) => record.slug === slug));
}

/** Any records as quiet lines, for the end of a text. Whoever has no page is left out. */
export const getLines = async (records: Array<{ href?: string }>): Promise<Line[]> => records.flatMap(({ href }) => (href ? (library().lines.get(href) ?? []) : []));

/** The address of every record that has a page. */
export const getAddresses = async () => [...library().lines.keys()];

/** Whatever holds the words somebody asks for, best first. `excerpt` shows the place when they stand only in a text. */
export async function searchLibrary(question: string): Promise<Array<Line & { excerpt?: string }>> {
  return find(library().index, question, Infinity).map(({ line, excerpt }) => ({ ...line, excerpt }));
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

function indexOf({ lines, saints, records, notes, stories, essays, collections, pilgrimages, places, traditions }: Library) {
  type Entry = Findable & { line: Line };
  const names = (named: Array<{ name: string }>) => named.map(({ name }) => name);
  const add = (href: string | undefined, more: Pick<Findable, "names" | "about" | "text">): Entry[] => {
    const line = href && lines.get(href);
    return line ? [{ title: plain(line.title), line, ...more }] : [];
  };
  return prepare([
    ...[...saints.values()].flatMap((saint) => add(saint.href, {
      names: [saint.shortName, ...saint.alsoKnownAs],
      about: [...names(saint.places), ...names(saint.traditions)],
      text: plainText([notes.get(saint.slug)?.body, records.get(saint.slug)?.life ?? saint.summary].join("\n"))
    })),
    ...[...stories.values(), ...essays.values(), ...collections.values(), ...pilgrimages.values()].flatMap((reading) => add(reading.href, {
      about: [...names(reading.saints), ...names(reading.places), ...names(reading.traditions)],
      text: plainText([reading.text.markdown, ...("stops" in reading ? reading.stops.map((stop) => `${plain(stop.title)}. ${stop.text.markdown}`) : [])].join("\n"))
    })),
    ...[...places.values()].flatMap((place) => add(place.href, { about: [place.region ?? "", ...names(place.saints)], text: place.summary })),
    ...[...traditions.values()].flatMap((tradition) => add(tradition.href, { about: names(tradition.saints), text: tradition.summary }))
  ]);
}
