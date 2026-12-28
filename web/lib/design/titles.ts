/**
 * Titles in two voices. One phrase of a title may lean: "Keep Shama *with you*". The asterisks are the whole notation,
 * in content files and in code. <Lean> turns them into <em>, plain() takes them away.
 */
import type { Picture } from "@/lib/library/schema";
import { lineWidth } from "./names";

export type Part = { text: string; leans: boolean };

export function partsOf(title: string): Part[] {
  // A dot between two phrases stays with the first one: no line begins with it.
  return title.replaceAll(" ·", "\u00a0·").split(/(\*[^*]+\*)/).filter(Boolean).map((text) => (text.startsWith("*") ? { text: text.slice(1, -1), leans: true } : { text, leans: false }));
}

/** For metadata, alternative texts and search: "Keep Shama with you". */
export const plain = (title: string) => title.replaceAll("*", "");

/** How wide the widest word of a page's title is, as a part of its type size. An opening needs that much room (<Hero>). */
export const widestWord = (title: string) =>
  Math.max(...partsOf(title).flatMap(({ text, leans }) => text.split(/\s+/).map((word) => lineWidth(word, leans) - 0.05 * word.length)));

/** The same for all of a title on one line. */
export const wholeLine = (title: string) => partsOf(title).reduce((sum, { text, leans }) => sum + lineWidth(text, leans), 0);

/** Fractions of the poster's width. One word may stand larger than two lines, and two larger than three. */
const ROOM = 0.86;
const LARGEST = [0.184, 0.174, 0.13, 0.104];
/** Titles are set a little closer than the font's own spacing. */
const TRACKING = -0.045;

/** What makes a break worse, in type size. The leaning phrase wants lines of its own more than anything else. */
const COST = { mixedLine: 0.026, splitPhrase: 0.011, splitName: 0.017, moreThanTwoLines: 0.006, hangingWord: 0.012, lonelyWord: 0.04 };
/** Never at the end of a line, and still less alone in one. */
const LITTLE = /^(?:a|an|the|of|and|to|at|with|for|in|sri|swami)$/i;

export type ArrangedTitle = { lines: Part[][]; size: number };

/**
 * Breaks a title into the lines of a poster and finds the largest type they fit in, as a fraction of the poster's width.
 * `room` is how wide a line may be, `most` how many of them may stand below each other.
 */
export function arrangeTitle(title: string, room = ROOM, most = LARGEST.length): ArrangedTitle {
  const words = partsOf(title).flatMap(({ text, leans }) => text.trim().split(/\s+/).filter(Boolean).map((word) => ({ text: word, leans })));
  let best: ArrangedTitle & { worth: number } = { lines: [words], size: 0, worth: -Infinity };
  for (const breaks of waysToBreak(words.length, most)) {
    const lines = breaks.map(([start, end]) => words.slice(start, end));
    const size = Math.min(LARGEST[lines.length - 1], room / Math.max(...lines.map(widthOf)));
    const worth = size - costOf(lines);
    if (worth > best.worth) best = { lines, size, worth };
  }
  return { lines: best.lines.map(joinVoices), size: best.size };
}

/** How a title stands on the picture of a poster. `place` is where: at the foot, unless the picture leaves room for it elsewhere. */
export function titleOn({ title: place }: Pick<Picture, "title">, title: string) {
  return { ...arrangeTitle(title, place && place.width / 100, place?.lines), place };
}

/** Every way to cut `count` words into one to `most` lines, as pairs of start and end. */
function* waysToBreak(count: number, most: number, start = 0): Generator<Array<[number, number]>> {
  yield [[start, count]];
  if (most === 1) return;
  for (let end = start + 1; end < count; end += 1) for (const rest of waysToBreak(count, most - 1, end)) yield [[start, end], ...rest];
}

function widthOf(line: Part[]) {
  const letters = line.map((word) => word.text).join(" ").length;
  return line.reduce((sum, word) => sum + lineWidth(word.text, word.leans), 0) + (line.length - 1) * 0.241 + letters * TRACKING;
}

function costOf(lines: Part[][]) {
  let cost = COST.moreThanTwoLines * Math.max(0, lines.length - 2);
  if (lines.length > 1) cost += COST.mixedLine * lines.filter((line) => line[0].leans !== line.at(-1)!.leans).length;
  lines.slice(0, -1).forEach((line, index) => {
    const [last, next] = [line.at(-1)!, lines[index + 1][0]];
    if (last.leans && next.leans) cost += COST.splitPhrase;
    // "Rang Avadhoot" is one person.
    if (!last.leans && !next.leans && /^\p{Lu}.*\p{L}$/u.test(last.text) && /^\p{Lu}/u.test(next.text)) cost += COST.splitName;
    if (last.leans === next.leans && LITTLE.test(last.text)) cost += COST.hangingWord;
  });
  if (lines.length > 2) cost += COST.lonelyWord * lines.filter((line) => line.length === 1 && LITTLE.test(line[0].text)).length;
  return cost;
}

/** Words that stand beside each other in the same voice become one part again. */
function joinVoices(line: Part[]) {
  return line.reduce<Part[]>((parts, word) => {
    const last = parts.at(-1);
    if (last?.leans === word.leans) last.text += ` ${word.text}`;
    else parts.push({ ...word });
    return parts;
  }, []);
}
