import type { Picture, Source } from "@/lib/library/schema";

/** What the end of a page names: where its text comes from, and who made its picture. */
export const sourcesOf = ({ source, picture }: { source?: Source; picture: Picture }): Source[] => [
  ...(source ? [source] : []),
  ...(picture.credit ? [{ title: `Picture: ${picture.credit}`, href: picture.origin }] : [])
];
