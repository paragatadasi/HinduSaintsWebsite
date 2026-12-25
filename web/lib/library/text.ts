/** What the library reads out of a text in Markdown. */

/** 66 seconds are 1:06. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

/** Everything a text names in one way, each once. */
export const named = (markdown: string, pattern: RegExp) => [...new Set([...markdown.matchAll(pattern)].map((match) => match[1]))];

/** Devotional texts are read slowly: 190 words a minute. */
export const minutesFor = (markdown: string) => Math.max(1, Math.round(plainText(markdown).split(/\s+/).length / 190));

/** A text without its marks, for counting, searching and previews. */
export const plainText = (markdown: string) =>
  markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^[#>\-\d.\s]+/gm, "").replace(/[*_`\\]/g, "").replace(/\s+/g, " ").trim();

export const firstWords = (markdown: string) => sentences(plainText(markdown), 150);

/** The first sentence or two, never cut in the middle of one. "A. C. Bhaktivedanta" and "c. 1838" are not the end of any. */
export function sentences(text: string, most: number) {
  const all = text.match(/(?:[^.!?]|(?<=(?:^|[^\p{L}])(?:\p{L}|ca|St|Dr|Mrs?|No|vol|pp))\.|\.(?=\d))+(?:[.!?]+["”’)]*\s*|$)/gu) ?? [text];
  let taken = "";
  for (const sentence of all) {
    if (taken && taken.length + sentence.length > most) break;
    taken += sentence;
  }
  return taken.trim();
}
