/** What was written under a post, made ready to be read beside its picture. */

import { sentences } from "@/lib/library/text";

/** On Instagram, lines with nothing but points or dashes keep paragraphs apart. */
const DIVIDER = /^[\s.·•_\-–—⠀]*$/;
const HASHTAGS = /(?:^|\s)#[^\s#]+/g;
/** What points to another post leads nowhere here: "(check back tomorrow to learn more about her husband)", "Stay tuned for some reels!" */
const OTHER_POSTS = /\s*\([^()]*\b(?:yesterday|tomorrow)\b[^()]*\)|^stay tuned\b.*/gi;
/** About the slides, which are not shown here. */
const NOTE = /^(?:correction|clarification)\b/i;

/** The first lines, about 340 letters. They stop after a sentence, and never leave one out in between. */
export function firstLines(caption: string, most = 340): string[] {
  const all = caption
    .split("\n")
    .map((line) => (DIVIDER.test(line) ? "" : line.replace(HASHTAGS, "").replace(OTHER_POSTS, "").replace(/\s+/g, " ").trim()))
    .join("\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const told = all.filter((paragraph) => !NOTE.test(paragraph));

  const lines: string[] = [];
  let left = most;
  for (const paragraph of told.length ? told : all) {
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

const isInQuotation = (text: string) => (text.match(/["“”„]/g) ?? []).length % 2 === 1;
