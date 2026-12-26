/**
 * What pages get from the library. schema.ts says what a file may contain, this says what a page can count on: links
 * that lead somewhere, pictures with their size, and people, places and texts already found.
 */
import type { Route } from "next";
import type { Chapter } from "@/lib/design/anchors";
import type { ArchivePost, DateOf, Film as FilmNote, Ground, Picture, Pigment, Portrait, PosterGround, RelationKind, Source, Words } from "./schema";

export type { ArchivePost as Post, DateOf, Ground, Picture, Portrait, RelationKind, Source, Words };

/** Something another record names. */
export type Ref = { slug: string; name: string; href: Route };

/** A long text in Markdown with everything it mentions, ready for <Prose>. */
export type Text = {
  markdown: string;
  chapters: Chapter[];
  minutes: number;
  /** People whose portraits stand in the text, by slug. */
  saints: Record<string, Pick<Saint, "name" | "href" | "portrait">>;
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
  /** What happened at a place, by its slug, and the chapters of the life that tell of it. */
  moments: Record<string, { text: string; chapters: Chapter[] }>;
  words: Words[];
  gallery: Picture[];
  sources: Source[];
  connections: Connection[];
  stories: Reading[];
  posts: ArchivePost[];
  pilgrimages: Pilgrimage[];
  /** Opens *Sit with me*. Original writing, never the saint's words. */
  invitation?: string;
};

/** A story, a film, an essay or a collection: whatever can be read or watched. */
export type Reading = {
  slug: string;
  href: Route;
  kind: "Story" | "Film" | "Journal" | "Collection";
  /** In two voices: "Keep Shama *with you*". */
  title: string;
  /** The small line on its poster: whose story it is, or that it is a collection. */
  over?: string;
  /** What a touch promises: "Read the story", "Watch · 1:06", "Open the collection". */
  promise: string;
  /** One sentence, or the first lines. */
  opening?: string;
  ground: PosterGround;
  picture: Picture;
  draft: boolean;
};

/** Anything in the library as one line of a list, ready for <Entry>: what answers a text, or what a search has found. */
export type Line = {
  href: Route;
  title: string;
  /** What it is, and how long it takes: "Journal · 7 min read". */
  over: string;
  ground: Ground | PosterGround | Pigment;
  picture?: Picture;
  portrait?: Portrait;
};

/** Who and what a text is about. */
export type Around = { saints: Saint[]; places: Place[]; traditions: Tradition[] };

export type Film = Omit<FilmNote, "still"> & { still: Picture };

/** What stories and essays have in common. `sources` begins with the post a text comes from. */
type Told = Reading & Around & { text: Text; echoes: Line[]; collections: Reading[]; sources: Source[]; posted?: string };
export type Story = Told & { film?: Film };
export type Essay = Told;
export type Collection = Reading & Around & { text: Text; essays: Essay[]; stories: Story[]; pilgrimage?: Pilgrimage; sources: Source[] };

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
  /** What its own page opens with. */
  banner?: Picture;
  ground: Ground;
  summary?: string;
  text?: Text;
  saints: Saint[];
  places: Ref[];
  sources: Source[];
  draft: boolean;
};

export type Stop = {
  slug: string;
  /** 1, 2, 3 … The Return has none. */
  number?: number;
  title: string;
  subtitle?: string;
  place?: string;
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
  source?: Source;
};
export type Circle = { slug: string; title: string; note?: string; heart?: string; major?: boolean; saints: string[] };
