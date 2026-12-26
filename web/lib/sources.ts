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

/** What the end of a page names: where its text comes from, and who made its picture. */
export const sourcesOf = ({ sources, picture }: { sources: Source[]; picture: Picture }): Source[] =>
  picture.credit ? [...sources, { part: "Picture", title: picture.credit, href: picture.origin }] : sources;

/** More than two stand in a list below a heading, and fewer when there is a lot to say about one of them. Otherwise each is a quiet line. */
export const areListed = (sources: Source[]) => sources.length > 2 || sources.some(({ note = "" }) => note.length > 200);
