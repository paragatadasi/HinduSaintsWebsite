/**
 * Puts the two shelves together: published records and new writing become the records pages ask for (records.ts).
 * This is the only place that knows about files, drafts, and which of two values wins.
 */
import "server-only";
import type { Route } from "next";
import { chaptersOf } from "@/lib/design/anchors";
import { labelOf, leaningName } from "@/lib/design/names";
import { madeBy, toName } from "@/lib/sources";
import { isPreview } from "@/lib/stage";
import { doorsOf, entranceTo, experienceIn, hostAfter, roomOf, type Host } from "./doors";
import { EXPERIENCES } from "./experiences";
import { readShelves } from "./files";
import { inTurn } from "./order";
import { linkerFor, type Named } from "./people";
import { postAbout, postOf } from "./posts";
import type { Around, Circle, Collection, Essay, Gathering, Line, Pilgrimage, Place, Profile, Reading, Ref, Relation, Saint, Story, Text, Tradition } from "./records";
import type { DateOf, Ground, Picture, RelationKind, Source } from "./schema";
import { sittingOf, type Sitting } from "./sitting";
import { clock, everyOne, firstWords, inAlphabet, minutesFor, plainText, portraitsIn, sentences, withNotes } from "./text";
import { reworded, rewordedBelow } from "./wording";

export type Library = ReturnType<typeof buildLibrary>;
type Shelves = ReturnType<typeof readShelves>;

export function buildLibrary(drafts = isPreview, { archive: pulled, editorial, art: described, namesakes = {}, wording = [] }: Omit<Shelves, "namesakes" | "wording"> & Partial<Shelves> = readShelves()) {
  // Pictures of ours that stand for one of the archive. A page of a post with a wrong date is drawn again, and shown in its place.
  const drawnAgain = new Map(Object.entries(described).flatMap(([src, { replaces }]) => (replaces ? [[replaces, src] as const] : [])));
  const archive = { ...pulled, posts: rewordedBelow(pulled.posts, wording).map((post) => ({ ...post, slides: post.slides.map((src) => drawnAgain.get(src) ?? src) })) };
  const shown = <T extends { status: "draft" | "published" }>(records: T[]) => records.filter(({ status }) => drafts || status === "published");
  const art = (src: string): Picture => {
    if (!described[src]) {
      // Somebody is still drawing it. In development the page shows without it, a build stops here.
      if (process.env.NODE_ENV !== "development") throw new Error(`${src} is not described in content/art.json`);
      return { src, width: 4, height: 5, alt: "", kind: "scene" };
    }
    const { note: _, ground: __, toned: ___, replaces: ____, ...picture } = described[src];
    return { src, ...picture };
  };
  const slidesIn = (folder?: string) => {
    const pages = folder ? Object.keys(described).filter((src) => src.startsWith(`${folder}/`)).toSorted() : [];
    if (folder && !pages.length) throw new Error(`content/art.json describes nothing in ${folder}`);
    return pages.map(art);
  };

  const names = {
    places: new Map([...archive.places, ...shown(editorial.places)].map(({ slug, name }) => [slug, name])),
    traditions: new Map([...archive.traditions, ...shown(editorial.traditions)].map(({ slug, name }) => [slug, name]))
  };
  const refs = (kind: "places" | "traditions", slugs: string[]): Ref[] =>
    [...new Set(slugs)].flatMap((slug) => (names[kind].has(slug) ? { slug, name: names[kind].get(slug)!, href: `/${kind}/${slug}` as Route } : []));
  // A place can name a saint whose own record does not name the place. Both pages then say so.
  const namedBy = (kind: "places" | "traditions", saint: string) =>
    [...archive[kind], ...shown<{ slug: string; saints: string[]; status: "draft" | "published" }>(editorial[kind])].filter(({ saints }) => saints.includes(saint)).map(({ slug }) => slug);
  // Whoever has a line of their own no longer stands in the wider tradition, even where the archive still says so.
  const leftBy = (saint: string) => shown(editorial.traditions).flatMap(({ saints, insteadOf }) => (saints.includes(saint) ? insteadOf : []));

  // Published records say who somebody is. Notes add to them, and introduce people the archive does not have.
  const notes = new Map([...shown(editorial.saints), ...(drafts ? editorial.saintDrafts : [])].map((note) => [note.slug, { ...note, words: note.words?.filter(({ status }) => drafts || status !== "draft").map((said) => ({ ...said, source: toName(said.source) })) }]));
  const records = new Map(reworded(archive.saints, wording).map((record) => [record.slug, record]));
  // Whoever can be sat with. `photograph: portrait` says that the portrait is a photograph itself, often the one of the archive.
  const sittings = new Map([...notes.values()].flatMap(({ slug, photograph, portrait, words }): Array<[string, Sitting]> => {
    const file = photograph === "portrait" ? portrait : photograph;
    const sitting = photograph ? sittingOf(file ? art(file) : records.get(slug)?.portrait, words) : undefined;
    return sitting ? [[slug, sitting]] : [];
  }));
  const everybody = [...new Set([...records.keys(), ...notes.keys()])].map((slug): Saint => {
    const [record, note] = [records.get(slug), notes.get(slug)];
    const name = record?.name ?? note!.name!;
    const drawn = note?.portrait ? { ...art(note.portrait), ground: described[note.portrait]?.ground ?? lot(slug), toned: described[note.portrait]?.toned ?? false } : undefined;
    const seen = drawn ?? record?.portrait;
    // An editor may choose another ground than the portrait suggests. It is then printed in that ink everywhere.
    const portrait = seen && { ...seen, ground: note?.ground ?? seen.ground };
    const places = refs("places", [...(record?.places ?? []).map((place) => place.slug), ...(note?.places ?? []), ...namedBy("places", slug)]);
    const left = leftBy(slug);
    const traditions = refs("traditions", [...(record?.traditions ?? []), ...(note?.traditions ?? []), ...namedBy("traditions", slug)].filter((one) => !left.includes(one)));
    const [born, samadhi] = [inWords(record?.born ?? note?.born), inWords(record?.samadhi ?? note?.samadhi)];
    // Whoever is published has a profile, even if a note was written about them when they had none.
    const href = !record && note?.page === false ? undefined : (`/saints/${slug}` as Route);
    return {
      slug,
      name,
      shortName: note?.shortName ?? name,
      sortName: record?.sortName ?? name.replace(/^(?:Sri|Swami|Sant)\s+/i, ""),
      alsoKnownAs: [...new Set([...(record?.alsoKnownAs ?? []), ...(note?.alsoKnownAs ?? [])])],
      href,
      sit: href && sittings.has(slug) ? (`/sit/${slug}` as Route) : undefined,
      ground: portrait?.ground ?? note?.ground ?? lot(slug),
      portrait,
      over: places[0]?.name.split(",")[0] ?? traditions[0]?.name,
      dates: born && samadhi ? lifespan(born, samadhi) : (record?.dates ?? (samadhi ? `Samadhi ${yearOf(samadhi)}` : born && `Born ${yearOf(born)}`)),
      born,
      samadhi,
      summary: record?.summary ?? note?.summary,
      places,
      traditions,
      draft: !record && note?.status === "draft"
    };
  });
  const saints = new Map(everybody.toSorted((left, right) => left.sortName.localeCompare(right.sortName, "en")).map((saint) => [saint.slug, saint]));
  const pick = <T>(shelf: Map<string, T>, slugs: string[]) => slugs.flatMap((slug) => shelf.get(slug) ?? []);

  // An approved text may lead to one that nobody has approved yet. Until then its words stand there without the link.
  const waits = new Set(drafts ? [] : waitingIn(editorial, archive));
  const approved = (markdown: string) => markdown.replace(/(?<!!)\[([^\]]*)\]\((\/[^)\s]*)\)/g, (link, words: string, to: string) => (waits.has(to.split(/[?#]/)[0]) ? words : link));
  // Whoever a text names for the first time is linked, unless the name belongs to somebody else in it (content/namesakes.json).
  const link = linkerFor([...saints.values()], [...names.places.values()].map((name) => name.split(",")[0]));
  const text = (markdown: string, address: string, { not = [], ...named }: Named = {}): Text => ({
    markdown: link(approved(markdown), { ...named, not: [...not, ...Object.keys(namesakes[address] ?? {})] }),
    chapters: chaptersOf(markdown),
    minutes: minutesFor(markdown),
    saints: Object.fromEntries(portraitsIn(markdown).flatMap(({ slug, picture }) => {
      const saint = saints.get(slug);
      return saint ? [[slug, { slug, name: saint.name, href: saint.href, portrait: picture ? art(picture) : (sittings.get(slug)?.photograph ?? saint.portrait) }]] : [];
    })),
    pictures: Object.fromEntries(everyOne(markdown, /!\[[^\]]*\]\((\/art\/[^)\s]+)\)/g).map((src) => [src, art(src)]))
  });
  const associated = (kind: "places" | "traditions", slug: string) => [...saints.values()].filter((saint) => saint[kind].some((ref) => ref.slug === slug));

  const placeNotes = new Map(shown(editorial.places).map((note) => [note.slug, note]));
  const traditionNotes = new Map(shown(editorial.traditions).map((note) => [note.slug, note]));
  const places = new Map([...names.places].map(([slug, name]): [string, Place] => {
    const [record, note] = [archive.places.find((place) => place.slug === slug), placeNotes.get(slug)];
    return [slug, {
      slug,
      name,
      href: `/places/${slug}` as Route,
      region: note?.region ?? record?.region,
      scope: record?.scope ?? "place",
      at: record?.at ?? note?.at,
      picture: note?.picture ? art(note.picture) : undefined,
      ground: note?.ground ?? lot(slug),
      summary: note?.summary,
      // The longer text of a place waits until somebody has approved it, on the preview as well.
      text: note?.status === "published" && saysMore(note.body, note.summary) ? text(note.body, `/places/${slug}`, { about: associated("places", slug).map((saint) => saint.slug) }) : undefined,
      saints: associated("places", slug),
      traditions: refs("traditions", [...(note?.traditions ?? []), ...[...traditionNotes.values()].filter((tradition) => tradition.places.includes(slug)).map((tradition) => tradition.slug)]),
      sources: note ? sourcesOf(note) : [],
      draft: !record && note?.status === "draft"
    }];
  }).toSorted(([, left], [, right]) => inAlphabet(left.name, right.name)));

  const traditions = new Map([...names.traditions].map(([slug, name]): Tradition => {
    const [record, note] = [archive.traditions.find((tradition) => tradition.slug === slug), traditionNotes.get(slug)];
    return {
      slug,
      name,
      href: `/traditions/${slug}` as Route,
      over: note?.over,
      picture: note?.picture ? art(note.picture) : undefined,
      ground: note?.ground ?? lot(slug),
      summary: note?.summary,
      text: note?.body && saysMore(note.body, note.summary) ? text(note.body, `/traditions/${slug}`, { about: associated("traditions", slug).map((saint) => saint.slug) }) : undefined,
      saints: associated("traditions", slug),
      places: refs("places", note?.places ?? []),
      sources: note ? sourcesOf(note) : [],
      draft: !record && note?.status === "draft"
    };
  }).toSorted((left, right) => inAlphabet(left.name, right.name)).map((tradition) => [tradition.slug, tradition]));

  const around = (note: { saints: string[]; places: string[]; traditions: string[] }): Around => ({ saints: pick(saints, note.saints), places: pick(places, note.places), traditions: pick(traditions, note.traditions) });

  /** Whom a poster is about: the name an editor has given it, or else the first of its saints. */
  const nameOn = ({ about, saints: [first] }: { about?: string; saints: string[] }) => about ?? (labelOf(saints.get(first)?.shortName ?? "") || undefined);
  // Readings name each other, so all of them are made before they are connected.
  const stories = new Map(shown(editorial.stories).toSorted((left, right) => inAlphabet(left.title, right.title)).map((note): [string, Story] => [note.slug, {
    ...around(note),
    slug: note.slug,
    href: `/stories/${note.slug}` as Route,
    kind: note.form === "watch" ? "Film" : "Story",
    title: note.title,
    over: nameOn(note),
    promise: note.form === "watch" ? `Watch · ${clock(note.film!.seconds)}` : "Read the story",
    opening: note.subtitle ?? firstWords(note.body),
    ground: note.ground,
    picture: art(note.picture),
    draft: note.status === "draft",
    text: text(note.body, `/stories/${note.slug}`, { about: note.saints }),
    slides: slidesIn(note.slides),
    film: note.film && { ...note.film, still: art(note.film.still) },
    echoes: [],
    collections: [],
    sources: sourcesOf(note),
    posted: note.posted
  }]));
  const essays = new Map(shown(editorial.journal).toSorted((left, right) => (right.posted ?? "").localeCompare(left.posted ?? "")).map((note): [string, Essay] => [note.slug, {
    ...around(note),
    slug: note.slug,
    href: `/journal/${note.slug}` as Route,
    kind: "Journal",
    title: note.title,
    over: nameOn(note),
    promise: "Read the essay",
    opening: note.opening,
    ground: note.ground,
    picture: art(note.picture),
    draft: note.status === "draft",
    text: text(note.body, `/journal/${note.slug}`, { about: note.saints }),
    slides: slidesIn(note.slides),
    echoes: [],
    collections: [],
    sources: sourcesOf(note),
    posted: note.posted
  }]));
  const collections = new Map(shown(editorial.collections).toSorted((left, right) => left.order - right.order).map((note): [string, Collection] => [note.slug, {
    ...around(note),
    slug: note.slug,
    href: `/collections/${note.slug}` as Route,
    kind: "Collection",
    title: note.title,
    over: "Collection",
    promise: "Open the collection",
    opening: note.tagline,
    ground: note.ground,
    picture: art(note.picture),
    draft: note.status === "draft",
    text: text(note.body, `/collections/${note.slug}`, { about: note.saints }),
    essays: pick(essays, note.essays),
    stories: pick(stories, note.stories),
    steps: note.steps,
    sources: sourcesOf(note)
  }]));
  for (const collection of collections.values()) for (const told of [...collection.essays, ...collection.stories]) told.collections.push(collection);

  // A pilgrimage is one text in many parts, and links everybody once on the whole way.
  const met = new Map(editorial.pilgrimages.map(({ slug }) => [slug, new Set<string>()]));
  const pilgrimages = new Map(shown(editorial.pilgrimages).map((note): [string, Pilgrimage] => [note.slug, {
    ...around(note),
    slug: note.slug,
    href: `/experiences/${note.slug}` as Route,
    title: note.title,
    over: note.over,
    invitation: note.invitation,
    picture: art(note.picture),
    text: text(note.body, `/experiences/${note.slug}`, { about: note.saints, met: met.get(note.slug) }),
    stops: note.stops.map((stop, index) => ({
      ...stop,
      number: index < note.stops.length - 1 ? index + 1 : undefined,
      picture: art(stop.picture),
      text: text(stop.body, `/experiences/${note.slug}`, { about: stop.saints, met: met.get(note.slug) }),
      saints: pick(saints, stop.saints),
      echoes: []
    })),
    echoes: [],
    sources: sourcesOf(note),
    draft: note.status === "draft"
  }]));

  // Everything as one line of a list, by its address. A pilgrimage may lead on to any of it.
  const lines = new Map<string, Line>([
    ...[...saints.values()].flatMap((saint): Line[] => (saint.href ? [{ href: saint.href, title: leaningName(saint.name), over: "Saint", ground: saint.ground, portrait: saint.portrait }] : [])),
    ...[...stories.values(), ...essays.values()].map((reading): Line => ({ ...lineOf(reading), over: reading.kind === "Film" ? `Film · ${clock((reading as Story).film!.seconds)}` : `${reading.kind} · ${reading.text.minutes} min read` })),
    ...[...collections.values()].map(lineOf),
    ...[...pilgrimages.values()].map((pilgrimage): Line => ({ href: pilgrimage.href, title: pilgrimage.title, over: "Pilgrimage", ground: "parchment", picture: pilgrimage.picture })),
    ...[...places.values()].map((place): Line => ({ href: place.href, title: place.name, over: place.region ? `Place · ${place.region}` : "Place", ground: place.ground, picture: place.picture })),
    ...[...traditions.values()].map((tradition): Line => ({ href: tradition.href, title: tradition.name, over: "Tradition", ground: tradition.ground, picture: tradition.picture }))
  ].map((line) => [line.href, line]));
  // Of two texts that echo each other both say so, once both of them and the echo itself are shown on this stage. What stands
  // first in the file comes first.
  const texts = new Map<string, Essay>([...stories, ...essays]);
  for (const { between, echo } of shown(editorial.echoes)) {
    const [one, other] = pick(texts, between);
    if (!other) continue;
    one.echoes.push({ reading: other, words: echo });
    other.echoes.push({ reading: one, words: echo });
  }
  // A collection leads to the pilgrimage of its week. A text leads to the experience it speaks of, or else to the saint it tells
  // of. A pilgrimage waits until it is published.
  const doorsTo = (slug = "") => { const first = EXPERIENCES.some((one) => one.slug === slug && (!one.pilgrimage || pilgrimages.has(slug))) ? entranceTo(slug) : undefined; return first && { first, others: [] }; };
  for (const note of shown(editorial.collections)) collections.get(note.slug)!.doors = doorsTo(note.pilgrimage);
  for (const told of [...stories.values(), ...essays.values()]) {
    told.host = hostAfter(told);
    const room = told.host && roomOf({ ...told.host, whose: whoseOf(notes.get(told.host.slug)?.lifeTitle) }, art);
    told.doors = doorsTo(experienceIn(told.text.markdown)) ?? (room && { first: room, others: [] });
  }
  for (const note of shown(editorial.pilgrimages)) {
    const pilgrimage = pilgrimages.get(note.slug)!;
    pilgrimage.echoes = pick(lines, note.echoes);
    note.stops.forEach((stop, index) => (pilgrimage.stops[index].echoes = pick(lines, stop.echoes)));
  }

  // The post of ours each page grew out of, by the address of the page.
  const cameFrom = (shelf: string, from: Iterable<{ slug: string; source?: Source; sources: Source[] }>) => [...from].map((one) => [`/${shelf}/${one.slug}`, postOf(one)] as const);
  const posts = new Map<string, string | undefined>([
    ...[...saints.keys()].map((slug) => [`/saints/${slug}`, postAbout(slug, archive.posts, notes.get(slug))] as const),
    ...cameFrom("stories", shown(editorial.stories)), ...cameFrom("journal", shown(editorial.journal)), ...cameFrom("collections", shown(editorial.collections)),
    ...cameFrom("places", placeNotes.values()), ...cameFrom("traditions", traditionNotes.values()), ...cameFrom("experiences", shown(editorial.pilgrimages))
  ]);

  const relations = relationsOf(saints, archive.saints, shown(editorial.relations));
  // Nobody stands in the sky without a thread. A circle waits until everybody in it is connected with somebody else in it on this stage.
  const isWoven = (members: string[]) => { const inside = new Set(relations.filter(({ between }) => between.every((slug) => members.includes(slug))).flatMap(({ between }) => between)); return members.every((slug) => inside.has(slug)); };
  const circles: Circle[] = shown(editorial.circles).filter((circle) => isWoven(circle.saints)).map(({ slug, title, note, heart, major, saints: members }) => ({ slug, title, note, heart, major, saints: members })).toSorted((left, right) => inAlphabet(left.title, right.title));

  return { archive, records, notes, noted: { places: placeNotes, traditions: traditionNotes }, sittings, saints, places, traditions, stories, essays, collections, pilgrimages, relations, circles, lines, posts, art, replaced: drawnAgain, text };
}

const lineOf = ({ href, title, kind, ground, picture }: Reading): Line => ({ href, title, over: kind, ground, picture });

/** Every reading that names a saint, a place or a tradition, stories first. */
const readingsAbout = ({ stories, essays, collections }: Library, kind: keyof Around, slug: string) =>
  [...stories.values(), ...essays.values(), ...collections.values()].filter((reading) => (reading[kind] as Array<{ slug: string }>).some((record) => record.slug === slug));

const walksTo = ({ pilgrimages }: Library, kind: keyof Around, slug: string) =>
  [...pilgrimages.values()].filter((pilgrimage) => (pilgrimage[kind] as Array<{ slug: string }>).some((record) => record.slug === slug));

/** Somebody to sit with, if they can be. */
const hostOf = ({ notes, relations }: Library, { slug, shortName, sit }: Saint): Host =>
  ({ slug, shortName, sit, whose: whoseOf(notes.get(slug)?.lifeTitle), connected: relations.some(({ between }) => between.includes(slug)) });

/** Only where somebody has written "His life" or "Her life". */
const whoseOf = (lifeTitle = "") => /^(?:his|her)\b/.exec(lifeTitle.toLowerCase())?.[0] as Host["whose"];

/** The life of a saint. One written for this site comes first, then the long account of the archive, then the short ones. */
const writtenOf = ({ notes, records }: Library, slug: string) => notes.get(slug)?.body || records.get(slug)?.life || records.get(slug)?.summary || notes.get(slug)?.summary;

/** Everything one saint's pages show. */
export function profileOf(library: Library, slug: string): Profile | undefined {
  const { records, notes, saints, relations, archive, replaced, text } = library;
  const [saint, record, note] = [saints.get(slug), records.get(slug), notes.get(slug)];
  if (!saint?.href) return undefined;
  const written = writtenOf(library, slug);
  const life = written ? withNotes(written) : undefined;
  const sitting = saint.sit && library.sittings.get(slug);
  // The portrait and the photograph of *Sit with me* are often two pictures. Whoever made them is named here.
  return {
    ...saint,
    lead: leadFrom(note?.summary ?? record?.summary, written),
    life: life && { ...text(life.markdown, saint.href, { not: [slug], about: relations.flatMap(({ between }) => (between.includes(slug) ? between : [])) }), title: note?.lifeTitle ?? "The *life*", notes: life.notes },
    words: note?.words ?? [],
    // An editor may have chosen another portrait. The one of the archive is then among the pictures.
    gallery: [...(note?.portrait && record?.portrait ? [record.portrait] : []), ...(record?.gallery ?? [])].filter(({ src }) => !replaced.has(src)),
    sources: uniqueSources([
      ...(note?.sources ?? []),
      note?.source,
      ...(record?.sources ?? []).map((source) => ({ part: "Further reading", ...source })),
      ...madeBy("Portrait", saint.portrait),
      ...madeBy("Photograph in Sit with me", sitting?.photograph.src === saint.portrait?.src ? undefined : sitting?.photograph)
    ]),
    connections: relations.flatMap(({ between: [one, other], kind, account, source }) => {
      const them = saints.get(one === slug ? other : one);
      if ((one !== slug && other !== slug) || !them) return [];
      return { saint: them, kind, account, source, as: record?.related.find((related) => related.slug === them.slug)?.as };
    }),
    told: inTurn(readingsAbout(library, "saints", slug), "saints", slug),
    posts: archive.posts.filter((post) => post.saints.includes(slug)),
    doors: doorsOf({ of: { kind: "saints", slug }, hosts: [hostOf(library, saint)], walks: walksTo(library, "saints", slug), art: library.art }),
    sitting
  };
}

/** Everything the page of a place or a tradition shows. */
export function gatheringOf(library: Library, kind: "places" | "traditions", slug: string): Gathering | undefined {
  const { notes, noted, places, traditions, art } = library;
  const record = library[kind].get(slug);
  if (!record) return undefined;
  const { href, name, text, sources, saints } = record;
  const among = <Record extends { slug: string }>(shelf: Map<string, Record>, refs: Ref[]) => [...shelf.values()].filter((one) => refs.some((ref) => ref.slug === one.slug));
  // A place has the traditions an editor named for it, and then those its saints belong to. A tradition has only the places an
  // editor named, or else those of its saints.
  const isPlace = "scope" in record;
  const own = isPlace ? among(traditions, record.traditions) : among(places, record.places);
  const ofSaints = isPlace ? among(traditions, saints.flatMap((saint) => saint.traditions)) : eachPrintOnce(among(places, saints.flatMap((saint) => saint.places)));
  return {
    kind: isPlace ? "Place" : "Tradition",
    slug, href, name, text, sources, saints,
    moments: Object.fromEntries(saints.flatMap((saint) => {
      const note = notes.get(saint.slug);
      const moment = isPlace ? note?.moments.find(({ place }) => place === slug) : undefined;
      return note && moment ? [[saint.slug, { text: moment.text, chapters: chaptersOf(writtenOf(library, saint.slug) ?? "").filter(({ title }) => moment.chapters.includes(title)) }]] : [];
    })),
    others: [...new Set([...own, ...(isPlace || !own.length ? ofSaints : [])])],
    throughSaints: !isPlace && !own.length,
    told: inTurn(readingsAbout(library, kind, slug), kind, slug),
    doors: doorsOf({ of: { kind, slug, name, saints: noted[kind].get(slug)?.saints }, hosts: saints.filter((saint) => saint.href).map((saint) => hostOf(library, saint)), walks: walksTo(library, kind, slug), art })
  };
}

/** Places somebody can picture. The archive knows a few of them under two names, and both have the same print. */
const eachPrintOnce = (places: Place[]) =>
  places.filter(({ scope, picture }, index) => scope === "place" && picture && places.findIndex((other) => other.picture?.src === picture.src) === index);

/** The relations somebody wrote about, and those the archive only names. An account always wins over a bare name. */
function relationsOf(saints: Map<string, Saint>, records: Array<{ slug: string; related: Array<{ slug: string; as: string }> }>, written: Array<Relation>): Relation[] {
  const pair = (one: string, other: string) => [one, other].toSorted().join(" ");
  const relations = new Map<string, Relation>();
  const words = (one: string, other: string) => relations.get(pair(one, other))?.as;
  for (const { slug, related } of records) {
    for (const { slug: other, as } of related) relations.set(pair(slug, other), { between: [slug, other], kind: kindOf(as), as: { ...words(slug, other), [other]: as } });
  }
  for (const { between, kind, account, brief, source } of written) relations.set(pair(...between), { between, kind, as: words(...between), account, brief, source: toName(source) });
  return [...relations.values()].filter(({ between }) => between.every((slug) => saints.has(slug)));
}

/** What the archive's word stands for. Where the word leaves it open, it stays open. */
function kindOf(word: string): RelationKind {
  if (/\b(guru|disciple|teacher|devotee)\b/i.test(word)) return "teacher";
  if (/\b(husband|wife|father|mother|parent|child|son|daughter|brother|sister|family)\b/i.test(word)) return "family";
  if (/\bincarnation\b/i.test(word)) return "identification";
  return /\blineage\b/i.test(word) ? "lineage" : "association";
}

/** A record without a colour of its own always gets the same one. */
function lot(slug: string): Ground {
  const grounds = ["oxblood", "teal", "forest", "night", "ochre"] as const;
  return grounds[[...slug].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7) % grounds.length];
}

/** A few dates were noted for a machine: 1945-09, 2014/11/30, 18.02.1836. People read them like all others: 18 February 1836. */
const inWords = (date?: DateOf): DateOf | undefined => date && {
  ...date,
  text: date.text
    .replace(/\b(\d{4})-(\d\d)(?:-(\d\d))?\b/, (_, year, month, day) => dayIn(year, month, day))
    .replace(/\b(\d{4})\/(\d\d)\/(\d\d)\b/, (_, year, month, day) => dayIn(year, month, day))
    .replace(/\b(\d\d)\.(\d\d)\.(\d{4})\b/, (_, day, month, year) => dayIn(year, month, day))
};
const dayIn = (year: string, month: string, day?: string) =>
  `${new Date(Date.UTC(2000, Number(month) - 1, Number(day ?? 1))).toLocaleString("en-GB", { day: day ? "numeric" : undefined, month: "long", timeZone: "UTC" })} ${year}`;

/** "1898–1968", "c. 1838–1918", "c. 563 BCE–c. 483 BCE", and only "15th Century" when that is all somebody knows. */
const lifespan = (born: DateOf, samadhi: DateOf) => [...new Set([yearOf(born), yearOf(samadhi)])].join("–");
const yearOf = ({ text, year, uncertain }: DateOf) => (year === undefined ? text : `${uncertain ? "c. " : ""}${Math.abs(year)}${year < 0 ? " BCE" : ""}`);

/** The first sentences of the short account. Where the life begins with the same words, the opening leaves them to it. */
function leadFrom(summary = "", life = "") {
  const lead = sentences(plainText(summary), 220);
  return lead && !plainText(life).startsWith(lead.slice(0, 60)) ? lead : undefined;
}

const sourcesOf = ({ source, sources }: { source?: Source; sources: Source[] }) => [source, ...sources].flatMap((one) => toName(one) ?? []);

/** The addresses of all drafts. What the archive knows has a page without its note. */
export function waitingIn({ saints, places, traditions, stories, journal, collections, pilgrimages }: Shelves["editorial"], archive: Shelves["archive"]): string[] {
  const shelves: Array<[string, Array<{ slug: string; status: string }>, Array<{ slug: string }>?]> = [["saints", saints, archive.saints], ["places", places, archive.places], ["traditions", traditions, archive.traditions], ["stories", stories], ["journal", journal], ["collections", collections], ["experiences", pilgrimages]];
  return shelves.flatMap(([shelf, notes, known = []]) => notes.filter(({ slug, status }) => status === "draft" && !known.some((record) => record.slug === slug)).map(({ slug }) => `/${shelf}/${slug}`));
}

/** A text that only repeats its summary is not shown a second time. */
const saysMore = (body: string, summary = "") => plainText(body) !== plainText(summary);

/** Each source once, as whoever names it first gives it. Our own notes come first, and they say which part of a text it supports. */
export function uniqueSources(sources: Array<Source | undefined>) {
  const named = new Map<string, Source>();
  for (const source of sources.flatMap((one) => toName(one) ?? [])) if (!named.has(source.href ?? source.title)) named.set(source.href ?? source.title, source);
  return [...named.values()];
}
