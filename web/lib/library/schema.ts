/**
 * The shape of everything the site can show. Files in content/ are checked against these schemas, and the types the
 * pages use are inferred from them, so a record that loads is a record that fits.
 *
 * Two shelves:
 *   content/archive/    what hindusaints.org publishes today. Written by scripts/pull-archive.ts, never by hand.
 *   content/editorial/  new writing for this site. One Markdown file each, and each one has its own `status`.
 */
import { z } from "zod";

/** `draft` never leaves the preview stage (lib/stage.ts). Only an editor changes a draft to `published`. */
export const Status = z.enum(["draft", "published"]);

const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lower case letters, digits and single hyphens");

/** A title in two voices. The words between asterisks lean: "Keep Shama *with you*". */
const Title = z.string().min(1).regex(/^[^*]*(?:\*[^*\s][^*]*\*[^*]*)?$/, "at most one phrase between asterisks may lean");

/** The colours a cover or a print is set on. Values and pairings live in styles/tokens.css. */
export const Ground = z.enum(["parchment", "oxblood", "ochre", "teal", "forest", "night"]);

/** The colours a poster is printed on: stronger ones, because it has to be seen from afar. */
export const PosterGround = z.enum(["parchment", "marigold", "blush", "clay", "vermilion", "rose", "plum", "indigo", "sky", "petrol", "forest", "celadon"]);

/** The colours the pictures of a pilgrimage are painted on (lib/design/pilgrimages.ts). */
export type Pigment = "terracotta" | "madder";

/** What a part of a page can lie on: the page itself, the warm band of quotations, or a cover colour. */
export type PageGround = z.infer<typeof Ground> | "paper" | "sand" | "linen" | "charcoal" | "dawn" | "sunset";

/** Percent of the picture's width and height. */
const Point = z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) });

/**
 * What a picture is evidence of. A photograph shows the person. A painting, a statue, a print or a scene is somebody's vision
 * of them, and the site never lets the two pass for each other.
 */
export const PictureKind = z.enum(["photograph", "portrait", "painting", "statue", "print", "scene", "slide", "still"]);

export const Picture = z.object({
  /** A file in public/ ("/art/…") or a picture of the archive ("/media/…"; next.config.ts knows where those are). */
  src: z.string().regex(/^\/(?:art|media)\//),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** What somebody who cannot see it should know. Empty only when the words beside it already say it. */
  alt: z.string(),
  kind: PictureKind,
  /** Who made it, and under which licence we may show it. */
  credit: z.string().optional(),
  /** The page it comes from. */
  origin: z.url().optional(),
  /** Where to look when the picture is cropped. */
  focus: Point.optional(),
  /** The face, as fractions of the picture: centre x, centre y, width, height. Lets every portrait meet the eye alike. */
  face: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  /** What a cut may show of it, as fractions of the picture: left, top, width, height. Handwriting at an edge then never stands there by halves. */
  within: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  /** Where the title stands on the picture of a poster, if not at its foot: its lower left corner, its width in percent, and at most how many lines. */
  title: Point.extend({ width: z.number().positive().max(100), lines: z.number().int().positive() }).optional(),
  /** Something on a poster runs off its left edge. Beside words it then needs a long soft edge, and any other poster a short one. */
  bleeds: z.boolean().optional()
});

/** A portrait knows which cover it makes, decided by the same rule as in the museum (lib/design/cover-ground.ts). */
export const Portrait = Picture.extend({ ground: Ground, toned: z.boolean() });

/** `text` is what people read ("c. 1838", "12 November 1898"); `year` is what the timeline and the filters use. */
export const DateOf = z.object({ text: z.string().min(1), year: z.number().int().optional(), uncertain: z.boolean().optional() });

export const Source = z.object({
  title: z.string().min(1),
  href: z.url().optional(),
  /** Who wrote it, and where it can be read. */
  by: z.string().optional(),
  /** Which part of the text it supports: a chapter, or two. */
  part: z.string().optional(),
  note: z.string().optional()
});

/**
 * Words somebody really said or wrote. `source` is required: the site never shows a quotation it cannot trace. With
 * `status: draft` they wait for an editor in a note that is published, and only the preview shows them. `told: true` says that
 * the life quotes them too, with a word or two that differ, so the profile leaves them to *Sit with me*. `attributed: true`
 * says that everybody gives them as theirs and no book does. The line below then says so.
 */
export const Words = z.object({ text: z.string().min(1), original: z.string().optional(), source: Source, status: Status.optional(), told: z.literal(true).optional(), attributed: z.literal(true).optional() });

/* ------------------------------------------------------------------ the archive: published today */

export const ArchiveSaint = z.object({
  slug: Slug,
  name: z.string().min(1),
  sortName: z.string().min(1),
  alsoKnownAs: z.array(z.string()).default([]),
  /** As the live site prints them: "1898–1968", "Samadhi 1918". Absent while the dates are in review. */
  dates: z.string().optional(),
  born: DateOf.optional(),
  samadhi: DateOf.optional(),
  /** The short account, plain text. */
  summary: z.string().optional(),
  /** The long account in Markdown, when it says more than the summary. */
  life: z.string().optional(),
  portrait: Portrait.optional(),
  gallery: z.array(Picture).default([]),
  places: z.array(z.object({ slug: Slug, name: z.string() })).default([]),
  traditions: z.array(Slug).default([]),
  related: z.array(z.object({ slug: Slug, as: z.string() })).default([]),
  sources: z.array(Source).default([])
});

export const ArchiveTradition = z.object({ slug: Slug, name: z.string().min(1), saints: z.array(Slug) });

export const ArchivePlace = z.object({
  slug: Slug,
  name: z.string().min(1),
  /** The state it lies in, or the country if that is not India. */
  region: z.string().optional(),
  /** Whole states are listed, but never drawn as a point on the map. */
  scope: z.enum(["place", "state"]).optional(),
  at: z.object({ latitude: z.number(), longitude: z.number() }).optional(),
  saints: z.array(Slug)
});

/** What comes from Instagram is a post. "Story" is kept for the stories written for this site. */
export const ArchivePost = z.object({
  id: z.string().min(1),
  href: z.url(),
  postedAt: z.iso.datetime(),
  caption: z.string(),
  slides: z.array(z.string().startsWith("/media/")).min(1),
  film: z.string().startsWith("/media/").optional(),
  saints: z.array(Slug)
});

/* ------------------------------------------------------------------ editorial: new writing */

/** `picture` names a file in public/, described once in content/art.json. */
const ArtPath = z.string().regex(/^\/art\/[a-z0-9/-]+\.(?:webp|jpg|svg)$/);

/** Where a text comes from and what was done to it, then whatever else it rests on. Shown at its end. */
const Origin = z.object({ source: Source.optional(), sources: z.array(Source).default([]) });

/** The folder with the pages of our own post, where they are illustrated in the look of the site. They stand in a row below the poster, in the order of their names. */
const Slides = z.string().regex(/^\/art\/slides\/[a-z0-9-]+$/).optional();

/** Where a name in a text belongs to somebody else: by the text's address, the saint it does not mean, and who it is. */
export const Namesakes = z.record(z.string().regex(/^\/[a-z]+\/[a-z0-9-]+$/), z.record(z.string(), z.string()));

/**
 * How some words of a published saint read here, where they leaned on an Instagram post (wording.ts), and some below a post, where
 * they tell what the life leaves out on purpose. An empty `to` takes them out. A `name` reads one way wherever the archive has it,
 * and `not` lists how else it is written there.
 */
const Change = z.object({ from: z.string().min(1), to: z.string(), why: z.string().min(1) });
export const Wording = z.union([
  Change.extend({ saint: Slug, in: z.enum(["summary", "life"]) }),
  Change.extend({ post: z.string().min(1), in: z.literal("caption") }),
  z.object({ name: z.string().min(1), not: z.array(z.string().min(1)).min(1), why: z.string().min(1) })
]);

/** Adds to a published saint, or introduces one who has no published record yet. Everything here is optional. */
export const SaintNote = Origin.extend({
  status: Status,
  /** Required only when the archive has no record under this slug. */
  name: z.string().optional(),
  /** False for somebody who appears in stories and in the network, but has no profile: a devotee, a child, a guest. Counts only while the archive has no record of them. */
  page: z.boolean().default(true),
  /** The name a sentence or a small label uses: "Shirdi Sai Baba", "Baba". */
  shortName: z.string().optional(),
  alsoKnownAs: z.array(z.string()).optional(),
  born: DateOf.optional(),
  samadhi: DateOf.optional(),
  /** One or two sentences for the opening of the profile. */
  summary: z.string().optional(),
  portrait: ArtPath.optional(),
  /** Whom somebody sees in *Sit with me*: a picture of its own, or `portrait` where that is one. An editor has looked at it: a real photograph, sharp, the whole head. Without it, or without words that have a source, nobody can sit down with them (sitting.ts). */
  photograph: z.union([z.literal("portrait"), ArtPath]).optional(),
  ground: Ground.optional(),
  places: z.array(Slug).optional(),
  /** What happened at a place in this life, and the headings of the chapters that tell of it. Shown beside the map. */
  moments: z.array(z.object({ place: Slug, text: z.string().min(1), chapters: z.array(z.string()).default([]) })).default([]),
  traditions: z.array(Slug).optional(),
  words: z.array(Words).optional(),
  /** What the profile calls its first chapter: "His *life*", "Her *life*". Without it, "The *life*": nobody guesses. */
  lifeTitle: Title.optional(),
  /** Says that `source` is a post of ours about this saint, and not one that only names them. For whoever has no post in the archive (posts.ts). */
  post: z.literal("source").optional()
});

export const Film = z.object({
  src: z.string().regex(/^\/(?:films|media)\//),
  /** What is seen before it plays: one picture out of the film. */
  still: ArtPath,
  seconds: z.number().positive(),
  /** WebVTT. A film with speech needs it before it can be published, unless its words are in the picture. */
  captions: z.string().startsWith("/films/").optional()
});

const People = z.object({
  saints: z.array(Slug).default([]),
  places: z.array(Slug).default([]),
  traditions: z.array(Slug).default([])
});

export const StoryNote = People.extend(Origin.shape).extend({
  status: Status,
  /** The poster carries the name of the first of its `saints`. If the story is about somebody else, such as the Divine Mother, it carries this one. */
  about: z.string().min(1).optional(),
  title: Title,
  subtitle: z.string().optional(),
  /** The poster promises one of the two, and the page keeps the promise. */
  form: z.enum(["read", "watch"]),
  /** The main colour of the poster. It decides which posters may hang beside it (lib/design/assortment.ts). */
  ground: PosterGround,
  picture: ArtPath,
  slides: Slides,
  film: Film.optional(),
  posted: z.iso.date().optional()
}).refine((story) => story.form === "read" || story.film, "a story to watch needs its film").refine((story) => story.about ?? story.saints[0], "the poster needs a name: one of the `saints`, or `about`");

export const CollectionNote = People.extend(Origin.shape).extend({
  status: Status,
  title: Title,
  tagline: z.string().optional(),
  ground: PosterGround,
  picture: ArtPath,
  /** Home names the first seven, and opens on the one in the middle. */
  order: z.number().int(),
  /** In the order they are meant to be read. The text of the collection itself is only the way in. */
  essays: z.array(Slug).default([]),
  stories: z.array(Slug).default([]),
  /**
   * Where a theme goes step by step, as Navaratri does night by night: the name of each step, and which of the essays and stories
   * above belong to it. They stand in this order, and each poster names its step. What belongs to none comes first.
   */
  steps: z.array(z.object({ name: z.string().min(1), of: z.array(Slug).min(1) })).default([]),
  /** The pilgrimage that came out of the same week. Its stops stand at the end. */
  pilgrimage: Slug.optional()
}).refine(({ essays, stories, steps }) => {
  const stepped = steps.flatMap(({ of }) => of);
  return new Set(stepped).size === stepped.length && stepped.every((slug) => [...essays, ...stories].includes(slug));
}, "each of the `steps` holds `essays` and `stories` of this collection, and none of them twice");

export const EssayNote = People.extend(Origin.shape).extend({
  status: Status,
  /** The name on the poster, where the essay is about one person. Every other poster says that it is an essay. */
  about: z.string().min(1).optional(),
  title: Title,
  /** Enough of the opening to decide whether to read on. */
  opening: z.string().min(1),
  /** The main colour of the poster, as for a story. */
  ground: PosterGround,
  picture: ArtPath,
  slides: Slides,
  posted: z.iso.date().optional()
});

export const PlaceNote = Origin.extend({
  status: Status,
  name: z.string().min(1),
  region: z.string().optional(),
  at: z.object({ latitude: z.number(), longitude: z.number() }).optional(),
  picture: ArtPath.optional(),
  ground: Ground.optional(),
  /** One or two sentences for the map and the print. */
  summary: z.string().optional(),
  saints: z.array(Slug).default([]),
  traditions: z.array(Slug).default([])
});

export const TraditionNote = Origin.extend({
  status: Status,
  name: z.string().min(1),
  /** The leaning line above the name: a place, or what the tradition is devoted to. */
  over: z.string().optional(),
  /** Its print. Its own page opens with it, too. */
  picture: ArtPath.optional(),
  ground: Ground.optional(),
  summary: z.string().optional(),
  saints: z.array(Slug).default([]),
  /** The wider traditions where its saints stood while it had no entry of its own. They leave those, whoever lists them there. */
  insteadOf: z.array(Slug).default([]),
  places: z.array(Slug).default([])
});

/**
 * What connects two saints. `kind` decides how the line is drawn, and the words always say it too:
 *   teacher         guru and disciple, or a saint and a devotee
 *   meeting         an encounter somebody recorded
 *   family          married, related, or of one household
 *   identification  devotees see one in the other, or as an incarnation
 *   lineage         one follows the other in a line of teachers
 *   association     named together, nothing more is claimed
 */
export const RelationKind = z.enum(["teacher", "meeting", "family", "identification", "lineage", "association"]);

export const RelationNote = z.object({
  status: Status,
  between: z.tuple([Slug, Slug]),
  kind: RelationKind,
  /** The answer to "What connects these two?", in one or two sentences. */
  account: z.string().min(1),
  /** The same in a few words, for a way that leads over several people. It reads alike from either end. */
  brief: z.string().min(1).max(60).optional(),
  source: Source.optional()
});

/** A tradition, a place or an idea that some lives share. Membership never proves that two people met. */
export const CircleNote = z.object({
  slug: Slug,
  status: Status,
  title: z.string().min(1),
  note: z.string().optional(),
  /** Whose face stands for the circle where all lives are seen at once. Without one, only the saints in it lead there. */
  heart: Slug.optional(),
  /** One of the few that are seen first, and larger. */
  major: z.boolean().optional(),
  saints: z.array(Slug).min(2)
});

/** Two stories or essays in which something alike happens, or that belong together. Both pages show the same words. */
export const EchoNote = z.object({
  status: Status,
  between: z.tuple([Slug, Slug]),
  /** What the two share, in a few words. */
  echo: z.string().min(1).max(260),
  /** The whole of it: what happens in the one and in the other. No page shows it. It is kept for what is made of the echoes later. */
  inFull: z.string().min(1).optional()
});

/** A pilgrimage keeps its order, and ends with a Return that is a stop of its own. */
export const PilgrimageNote = People.extend(Origin.shape).extend({
  status: Status,
  title: Title,
  over: z.string(),
  /** The words of the first step: "Walk to the first temple". */
  invitation: z.string(),
  picture: ArtPath,
  /** What can be read next: addresses of anything on the site. What two texts share stands in echoes.json. */
  echoes: z.array(z.string().startsWith("/")).default([])
});

export const StopNote = z.object({
  title: Title,
  subtitle: z.string().optional(),
  place: z.string().optional(),
  /** The place on the map this stop lies at, where the two have different names: the forest Vrindavana, and Vrindavan. */
  at: Slug.optional(),
  /** A line from the reading or from scripture. The last page of the walk shows it large, with its source. At a stop it is only kept. */
  verse: z.string().optional(),
  verseSource: z.string().optional(),
  picture: ArtPath,
  /** Where this stop lies in the opening picture. That part of it is its coin on the thread. Percent. */
  spot: Point.optional(),
  saints: z.array(Slug).default([]),
  echoes: z.array(z.string().startsWith("/")).default([])
});

/** content/art.json: every picture in public/art, described once. */
export const Art = z.record(ArtPath, Picture.omit({ src: true }).extend({
  /** Only for the people who maintain the site: where it came from, and what is still missing. */
  note: z.string().optional(),
  /** The picture of the archive it stands for: a smaller copy, which no gallery then shows a second time, or a page of a post with a mistake in it. */
  replaces: z.string().startsWith("/media/").optional(),
  ground: Ground.optional(),
  toned: z.boolean().optional()
}));

export type Status = z.infer<typeof Status>;
export type Ground = z.infer<typeof Ground>;
export type PosterGround = z.infer<typeof PosterGround>;
export type Picture = z.infer<typeof Picture>;
export type Portrait = z.infer<typeof Portrait>;
export type DateOf = z.infer<typeof DateOf>;
export type Source = z.infer<typeof Source>;
/** As a page gets them. The source is missing where the content has nothing but a post of our own to name (lib/sources.ts). */
export type Words = Omit<z.infer<typeof Words>, "source"> & { source?: Source };
export type Film = z.infer<typeof Film>;
export type RelationKind = z.infer<typeof RelationKind>;
export type ArchiveSaint = z.infer<typeof ArchiveSaint>;
export type ArchivePost = z.infer<typeof ArchivePost>;
export type Wording = z.infer<typeof Wording>;
