import type { Picture, Source } from "@/lib/library/schema";

/** What the end of a page names: where its text comes from, and who made its picture. */
export const sourcesOf = ({ sources, picture }: { sources: Source[]; picture: Picture }): Source[] =>
  picture.credit ? [...sources, { part: "Picture", title: picture.credit, href: picture.origin }] : sources;

/** More than two stand in a list below a heading, and fewer when there is a lot to say about one of them. Otherwise each is a quiet line. */
export const areListed = (sources: Source[]) => sources.length > 2 || sources.some(({ note = "" }) => note.length > 200);
