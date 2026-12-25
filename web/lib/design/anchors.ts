/** The address of a chapter inside its page: "Under the neem tree" is #under-the-neem-tree. */
export const anchorOf = (heading: string) =>
  heading.replaceAll("*", "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

export type Chapter = { id: string; title: string };

/** The chapters of a text in Markdown, in order. */
export const chaptersOf = (text: string): Chapter[] =>
  [...text.matchAll(/^#{1,2}\s+(.+)$/gm)].map(([, title]) => ({ id: anchorOf(title), title: title.replaceAll("*", "").trim() }));
