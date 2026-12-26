import type { Picture, Source } from "@/lib/library/schema";

/** What the end of a page names: where its text comes from, and who made its picture. */
export const sourcesOf = ({ sources, picture }: { sources: Source[]; picture: Picture }): Source[] =>
  picture.credit ? [...sources, { title: `Picture: ${picture.credit}`, href: picture.origin }] : sources;
