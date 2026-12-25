/** The address of a chapter inside its page: "Under the neem tree" is #under-the-neem-tree. */
export const anchorOf = (heading: string) =>
  heading.replaceAll("*", "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

export type Chapter = { id: string; title: string };

/** The chapters of a text in Markdown, in order. The mark of a note (lib/library/text.ts) is no part of a title. */
export const chaptersOf = (text: string): Chapter[] =>
  [...text.matchAll(/^#{1,2}\s+(.+)$/gm)].map(([, heading]) => heading.replace(/\[[^\]]*\]\(#note-\d+\)/g, "")).map((title) => ({ id: anchorOf(title), title: title.replaceAll("*", "").trim() }));
