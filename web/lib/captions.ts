/** What was written under a post, made ready to be read beside its pages. */

import { sentences, sentencesOf } from "@/lib/library/text";

/** On Instagram, lines with nothing but points, dashes or stars keep paragraphs apart. */
const DIVIDER = /^[\s.·•*#@_\-–—⠀]*$/;
/** They stand at the end, and some of them were written with a slip. */
const HASHTAGS = /(?:(?<!\S)[.:@]+)?#+[^\s#]*/g;
/** What stood among them, and who wrote the post. */
const LEFT_OVER = /^(?:[Hh]ashtags:|[Ee]dited by .*|\p{Ll}+)$/u;
/** Small pictures are ornaments there. */
const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{FE0F}\u{200D}]+ ?/gu;
/** What leads to another post, or to somebody on Instagram, leads nowhere here: "(see yesterday's post)", "Stay tuned for some reels!" */
const ELSEWHERE = String.raw`\b(?:yesterday|tomorrow|in the comments|stay tuned|check (?:out|back)|swipe through|see (?:earlier|the) posts?|posts? (?:on|from))\b|@\w`;
const IN_BRACKETS = new RegExp(String.raw`\s*\([^()]*(?:${ELSEWHERE})[^()]*\)`, "gi");
const LEADS_AWAY = new RegExp(ELSEWHERE, "i");
/** About the pages, and written after they were posted. */
const NOTE = /^(?:correction|clarification)\b/i;
/** What a keyboard writes, and what a book prints. */
const PRINTED: Array<[RegExp, string]> = [[/„([^“”"]*)[“”"]/g, "“$1”"], [/(?<=^|[\s([—])"/g, "“"], [/"/g, "”"], [/(?<=^|[\s([—“])'/g, "‘"], [/['´`]/g, "’"], [/(?<!\.)\.\.(?!\.)/g, "."], [/\s+/g, " "]];

export type Caption = { told: string[]; /** What was put right later. */ notes: string[] };

/** A caption in paragraphs, without whatever makes sense only on Instagram. */
export function captionOf(caption: string): Caption {
  const all = caption
    .replaceAll("@paramahamsa_vishwananda", "Paramahamsa Vishwananda")
    .replace(EMOJI, "")
    .split("\n")
    .map((line) => (DIVIDER.test(line) ? "" : ownWords(line)))
    .join("\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph && !LEFT_OVER.test(paragraph));
  const notes = all.filter((paragraph) => NOTE.test(paragraph)).map((note) => note.replace(NOTE, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase()));
  // One of the posts has nothing but its correction.
  return notes.length < all.length ? { told: all.filter((paragraph) => !NOTE.test(paragraph)), notes } : { told: notes, notes: [] };
}

function ownWords(line: string) {
  const words = sentencesOf(line.replace(HASHTAGS, "").replace(IN_BRACKETS, "")).filter((sentence) => !LEADS_AWAY.test(sentence)).join("");
  return PRINTED.reduce((text, [typed, printed]) => text.replace(typed, printed), words).trim();
}

/** The first lines, about 340 letters. They stop after a sentence, and never leave one out in between. */
export function firstLines(told: string[], most = 340): string[] {
  const lines: string[] = [];
  let left = most;
  for (const paragraph of told) {
    const words = sentences(paragraph, left);
    const cut = words.length < paragraph.length;
    // Somebody who begins to speak is heard to the end, or not at all.
    if (lines.length && (words.length > left || (cut && isInQuotation(words)))) break;
    lines.push(words);
    left -= words.length;
    if (cut || left < most / 4) break;
  }
  return lines;
}

const isInQuotation = (text: string) => (text.match(/[“”]/g) ?? []).length % 2 === 1;
