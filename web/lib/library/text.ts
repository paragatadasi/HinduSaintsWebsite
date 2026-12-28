/** What the library reads out of a text in Markdown. */

/** 66 seconds are 1:06. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

/** Everything a text names in one way, each once. */
export const everyOne = (markdown: string, pattern: RegExp) => [...new Set([...markdown.matchAll(pattern)].map((match) => match[1]))];

/** Everybody whose portrait stands in a text, and the picture somebody has chosen for it, if not theirs. */
export const portraitsIn = (markdown: string) => [...markdown.matchAll(/!\[[^\]]*\]\(saint:([\w-]+)(?: "([^"]+)")?\)/g)].map(([, slug, picture]) => ({ slug, picture }));

/** Devotional texts are read slowly: 190 words a minute. */
export const minutesFor = (markdown: string) => Math.max(1, Math.round(plainText(markdown).split(/\s+/).length / 190));

/** A text without its marks, for counting, searching and previews. */
export const plainText = (markdown: string) =>
  markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[[^\]]*\]\(#note-\d+\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^[#>\-\d.\s]+/gm, "").replace(/[*_`\\]/g, "").replace(/\s+/g, " ").trim();

const RAISED = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/**
 * Notes for readers stand at the end of a life as its last chapter, "## Notes" with a numbered list, and ¹ or ² in the
 * text say where they belong. The chapter is taken out, and each mark becomes a link to its note. After a year a small
 * number is a mark, after any other number it belongs to that number: 1938¹, but 10².
 */
export function withNotes(written: string): { markdown: string; notes: string[] } {
  const [text, list] = written.split(/\n## Notes\n+(?=1\. )/);
  if (!list) return { markdown: written, notes: [] };
  const notes = list.trim().split(/\n+(?=\d+\. )/).map((note) => note.replace(/^\d+\. +/, "").replace(/\\(.)/g, "$1"));
  let next = 1;
  const markdown = text.trimEnd().replace(/(?<=\D|(?<!\d)(?:1\d|20)\d\d)[⁰¹²³⁴-⁹]+/g, (mark) => {
    const number = [...mark].map((digit) => RAISED.indexOf(digit)).join("");
    return Number(number) === next && next++ <= notes.length ? `[${mark}](#note-${number})` : mark;
  });
  return { markdown, notes };
}

export const firstWords = (markdown: string) => sentences(plainText(markdown), 150);

/** What stands below the title of a text. Where the text itself begins with the same words, nobody has to read them twice. */
export const leadOf = ({ opening, text }: { opening?: string; text: { markdown: string } }) =>
  opening && !plainText(text.markdown).startsWith(plainText(opening)) ? opening : undefined;

/** Every sentence with the space after it. "A. C. Bhaktivedanta" and "c. 1838" are not the end of any. */
export const sentencesOf = (text: string): string[] => text.match(/(?:[^.!?]|(?<=(?:^|[^\p{L}])(?:\p{L}|ca|St|Dr|Mrs?|No|vol|pp))\.|\.(?=\d))+(?:[.!?]+["”’)]*\s*|$)/gu) ?? [text];

/** The first sentence or two, never cut in the middle of one. */
export function sentences(text: string, most: number) {
  let taken = "";
  for (const sentence of sentencesOf(text)) {
    if (taken && taken.length + sentence.length > most) break;
    taken += sentence;
  }
  return taken.trim();
}

/** For everything that stands in the order of the alphabet. As in a library, "The jug of oil" stands under J. */
export const inAlphabet = (one: string, other: string) => filed(one).localeCompare(filed(other), "en");
const filed = (title: string) => title.replaceAll("*", "").replace(/^(?:the|an?)\s+/i, "");
