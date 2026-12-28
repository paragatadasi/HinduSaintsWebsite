/**
 * What pages get from the library. schema.ts says what a file may contain, this says what a page can count on: links
 * that lead somewhere, pictures with their size, and people, places and texts already found.
 */
import type { Route } from "next";
import type { Chapter } from "@/lib/design/anchors";
import type { Experience } from "./experiences";
import type { ArchivePost, DateOf, Film as FilmNote, Ground, Picture, Pigment, Portrait, PosterGround, RelationKind, Source, Words } from "./schema";
import type { Sitting } from "./sitting";

export type { ArchivePost as Post, DateOf, Ground, Picture, Portrait, RelationKind, Source, Words };

/** Something another record names. */
export type Ref = { slug: string; name: string; href: Route };

/** A long text in Markdown with everything it mentions, ready for <Prose>. */
export type Text = {
  markdown: string;
  chapters: Chapter[];
  minutes: number;
  /** People whose portraits stand in the text, by slug. They are large there, so the photograph of *Sit with me* comes before the portrait. */
  saints: Record<string, Pick<Saint, "slug" | "name" | "href"> & { portrait?: Picture }>;
  /** Pictures between the paragraphs, by path. */
  pictures: Record<string, Picture>;
};

/** A saint as a cover, a medallion or a line in a list shows them. */
export type Saint = {
  slug: string;
  name: string;
  /** For a small label or in a sentence: "Baba". */
  shortName: string;
  sortName: string;
  alsoKnownAs: string[];
  /** Absent for people who appear in stories but have no profile. */
  href?: Route;
  /** The way to *Sit with me*. Absent for whoever has no photograph in high quality, or no words with a source (sitting.ts). */
  sit?: Route;
  ground: Ground;
  portrait?: Portrait;
  /** The small line on the cover: a place, or else a tradition. */
  over?: string;
  dates?: string;
  born?: DateOf;
  samadhi?: DateOf;
  summary?: string;
  places: Ref[];
  traditions: Ref[];
  draft: boolean;
};

export type Connection = {
  saint: Saint;
  /** How the archive names it: "Disciple", "Associated". */
  as?: string;
  kind: RelationKind;
  /** The answer to "What connects these two?" */
  account?: string;
  source?: Source;
};

export type Profile = Saint & {
  /** One or two sentences for the opening. */
  lead?: string;
  /** `notes` are what a reader should know about a sentence of it, in the order of their marks. */
  life?: Text & { title: string; notes: string[] };
  words: Words[];
  gallery: Picture[];
  sources: Source[];
  connections: Connection[];
  /** In the order somebody meets them (order.ts). */
  told: Told[];
  posts: ArchivePost[];
  doors?: Doors;
  /** What waits in *Sit with me*, for whoever can be sat with. */
  sitting?: Sitting;
};

/** One of the texts that tell of a saint, a place or a tradition: a collection, a story, a film or an essay. */
export type Told = Reading & { text: Text };

/** A quiet way into something that is not a text: a room to sit in, a pilgrimage or one of its stops, the map. */
export type Door = {
  href: Route;
  /** What it is, or whose. */
  over: string;
  title: string;
};

/** The way into an experience that stands on a page as a whole landscape (components/landscape/entrance.tsx). */
export type Entrance = Door & {
  /** What waits there, in a sentence or two. */
  line?: string;
  /** What a touch does. */
  action: string;
  /** Its painted land: an hour of the day on Home, or the painting of a room with its lamp and whoever sits there, in percent of it. */
  land: Experience["slug"] | { painting: Picture; lamp: { x: number; y: number }; figure: { x: number; y: number; width: number; height: number } };
};

/** The experience that belongs most closely to a page, and whatever else can be entered from there. */
export type Doors = { first: Entrance; others: Door[] };

/** A story, a film, an essay or a collection: whatever can be read or watched. */
export type Reading = {
  slug: string;
  href: Route;
  kind: "Story" | "Film" | "Journal" | "Collection";
  /** In two voices: "Keep Shama *with you*". */
  title: string;
  /** The small line on its poster: whom it is about, or that it is a collection. Beside other kinds it says what it is (lib/design/poster-label.ts). */
  over?: string;
  /** What a touch promises: "Read the story", "Watch · 1:06", "Open the collection". */
  promise: string;
  /** One sentence, or the first lines. */
  opening?: string;
  ground: PosterGround;
  picture: Picture;
  draft: boolean;
};

/** Anything in the library as one line of a list, ready for <Entry>: what a pilgrimage leads on to, or what a search has found. */
export type Line = {
  href: Route;
  title: string;
  /** What it is, and how long it takes: "Journal · 7 min read". */
  over: string;
  ground: Ground | PosterGround | Pigment;
  picture?: Picture;
  portrait?: Portrait;
};

/** What the search in the header knows of a record: what it is called and what it has to do with, but no word that stands only in its text. */
export type Name = Pick<Line, "href" | "over"> & Partial<Pick<Line, "ground" | "picture" | "portrait">> & { title: string; names?: string[]; about?: string[] };

/** Who and what a text is about. */
export type Around = { saints: Saint[]; places: Place[]; traditions: Tradition[] };

export type Film = Omit<FilmNote, "still"> & { still: Picture };

/** Another text in which something alike happens, and what the two share. */
export type Echo = { reading: Reading; words: string };

/** What stories and essays have in common. */
/** `host` is whoever can be sat with after it, where it is clear whom it tells of. */
export type Essay = Reading & Around & { text: Text; slides: Picture[]; echoes: Echo[]; collections: Reading[]; host?: Saint; doors?: Doors; sources: Source[]; posted?: string };
export type Story = Essay & { film?: Film };
export type Collection = Reading & Around & {
  text: Text;
  essays: Essay[];
  stories: Story[];
  /** "Day 1" and the slugs of what belongs to it (lib/design/poster-label.ts). */
  steps: Array<{ name: string; of: string[] }>;
  doors?: Doors;
  sources: Source[];
};

export type Place = Ref & {
  /** "Maharashtra" */
  region?: string;
  /** A whole state is listed, but never drawn as a point. */
  scope: "place" | "state";
  at?: { latitude: number; longitude: number };
  picture?: Picture;
  ground: Ground;
  summary?: string;
  /** Only where there is more to say than the summary. */
  text?: Text;
  saints: Saint[];
  traditions: Ref[];
  sources: Source[];
  draft: boolean;
};

export type Tradition = Ref & {
  /** What it is devoted to, in a few words. */
  over?: string;
  /** Its print. */
  picture?: Picture;
  ground: Ground;
  summary?: string;
  text?: Text;
  saints: Saint[];
  places: Ref[];
  sources: Source[];
  draft: boolean;
};

/** A place or a tradition with everything that belongs to it, for the parts of its page. */
export type Gathering = Pick<Place & Tradition, "slug" | "href" | "name" | "text" | "saints" | "sources"> & {
  kind: "Place" | "Tradition";
  /** What some of its saints did at this place, by their slug, and the chapters of their lives that tell of it. */
  moments: Record<string, { text: string; chapters: Chapter[] }>;
  /** The traditions of a place, or the places of a tradition. */
  others: Array<Place | Tradition>;
  /** Nobody has named a place of this tradition yet, so these are the places of its saints. */
  throughSaints?: boolean;
  /** In the order somebody meets them (order.ts). */
  told: Told[];
  doors?: Doors;
};

export type Stop = {
  slug: string;
  /** 1, 2, 3 … The Return has none. */
  number?: number;
  title: string;
  subtitle?: string;
  place?: string;
  /** The place it lies at, if that has another name. */
  at?: string;
  verse?: string;
  verseSource?: string;
  picture: Picture;
  /** Where it lies in the opening picture, in percent. */
  spot?: { x: number; y: number };
  text: Text;
  saints: Saint[];
  echoes: Line[];
};

export type Pilgrimage = Around & {
  slug: string;
  href: Route;
  title: string;
  over: string;
  invitation: string;
  picture: Picture;
  text: Text;
  /** In walking order. The last one is always the Return. */
  stops: Stop[];
  echoes: Line[];
  sources: Source[];
  draft: boolean;
};

export type Relation = {
  between: [string, string];
  kind: RelationKind;
  /** What the archive calls each of the two for the other: `{ "sri-meher-baba": "Disciple", "sri-hazrat-babajan": "Guru" }`. */
  as?: Record<string, string>;
  /** The answer to "What connects these two?" */
  account?: string;
  /** The same in a few words. */
  brief?: string;
  source?: Source;
};
export type Circle = { slug: string; title: string; note?: string; heart?: string; major?: boolean; saints: string[] };
