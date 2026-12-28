import type { Picture, Source } from "@/lib/library/schema";

/** Our posts and our own pages. */
const OURS = /^https:\/\/(www\.)?(instagram\.com|hindusaints\.org)\//;

/**
 * A source as a page may name it. Most of our texts began as a post of @hindu_saints, and the content files keep which one,
 * for us. No page gives ourselves as a source: a post or a page of our own is left out. A work that was only quoted in one
 * keeps its name, without the link.
 */
export function toName(source?: Source): Source | undefined {
  if (!source?.href || !OURS.test(source.href)) return source;
  const { title, by, part } = source;
  return /\bHindu Saints\b|^Our post\b/.test(title) ? undefined : { title, by, part };
}

/** Who made a picture. `part` says which: a word that begins as those in MADE do. */
export const madeBy = (part: string, picture?: Picture): Source[] => (picture?.credit ? [{ part, title: picture.credit, href: picture.origin }] : []);
const MADE = /^(?:Picture|Portrait|Photograph)\b/;

type Read = { sources: Source[]; picture: Picture; text: { saints: Record<string, { name: string; portrait?: Picture }> } };

/** What the end of a page names: where its text comes from, and who made its picture and the portraits in the text. */
export const sourcesOf = ({ sources, picture, text }: Read): Source[] =>
  [...sources, ...madeBy("Picture", picture), ...Object.values(text.saints).flatMap(({ name, portrait }) => madeBy(`Portrait of ${name}`, portrait))];

/**
 * More than two stand in a list below a heading, and fewer when there is a lot to say about one of them. Otherwise each is a
 * quiet line. Whoever made the pictures never makes a list of it.
 */
export function areListed(sources: Source[]) {
  const works = sources.filter(({ part = "" }) => !MADE.test(part));
  return works.length > 2 || works.some(({ note = "" }) => note.length > 200);
}
