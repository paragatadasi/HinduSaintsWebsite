/**
 * How a saint's name is broken into lines on a cover, and which part of it leans. The museum's entrance screen uses the
 * same rule (kiosk/…/image/Names.kt), so a name breaks at the same place on the wall and on the web.
 *
 * Names are arranged on the server, so the letters are measured from a table. Georgia and its stand-in Gelasio have the
 * same widths, which is why one table serves both.
 */

/** Widths of the characters 32–126 in thousandths of the type size. */
const UPRIGHT = [241,331,412,643,610,817,710,215,375,375,472,643,270,374,270,469,614,430,559,552,565,528,566,502,596,566,312,312,643,643,643,479,929,671,654,642,749,653,599,725,815,390,518,694,604,927,767,744,610,744,702,561,619,756,667,976,710,615,602,375,469,375,643,643,500,504,560,454,574,483,325,509,582,293,292,536,286,881,591,539,571,560,410,432,345,575,497,737,505,492,444,430,375,430,643];
const LEANING = [241,331,412,643,610,817,710,215,375,375,472,643,270,374,270,469,614,430,559,552,565,528,566,497,596,566,384,384,643,643,643,479,929,671,654,642,749,653,599,725,815,390,518,694,604,927,767,730,610,730,702,561,619,756,667,976,710,615,602,375,469,375,643,643,500,573,554,454,575,472,329,573,562,297,291,528,285,879,590,537,578,555,461,431,347,575,538,822,501,560,444,430,375,430,643];

/** Fractions of the cover's width. */
const ROOM = 0.824;
const LARGEST = 0.125;
const LARGEST_OF_THREE = 0.1;
/** Below this a second line is not enough. */
const SMALL = 0.092;
/** How much longer the longest line may become to avoid a break that reads badly. */
const ODD = 1.6;

export type ArrangedName = {
  /** One to three lines. The last of several lines leans. */
  lines: string[];
  /** The largest type that fits, as a fraction of the cover's width. */
  size: number;
};

export function arrangeName(name: string, measure: typeof lineWidth = lineWidth): ArrangedName {
  const words = name.trim().split(/\s+/);
  const whole = words.join(" ");
  const wholeSize = Math.min(LARGEST, ROOM / measure(whole, false));
  if (words.length === 1 || (whole.length <= 10 && wholeSize >= LARGEST)) return { lines: [whole], size: wholeSize };

  const two = bestBreak(words, 2, measure);
  const twoSize = Math.min(LARGEST, ROOM / two.longest);
  if (twoSize >= SMALL || words.length < 3) return { lines: two.lines, size: twoSize };

  const three = bestBreak(words, 3, measure);
  const threeSize = Math.min(LARGEST_OF_THREE, ROOM / three.longest);
  return threeSize > twoSize ? { lines: three.lines, size: threeSize } : { lines: two.lines, size: twoSize };
}

/** The same name as a title in two voices: "Shirdi *Sai Baba*". A name of one line stays upright. */
export function leaningName(name: string) {
  const { lines } = arrangeName(name);
  return lines.length === 1 ? lines[0] : `${lines.slice(0, -1).join(" ")} *${lines.at(-1)}*`;
}

export function lineWidth(line: string, leaning: boolean) {
  const widths = leaning ? LEANING : UPRIGHT;
  // Marks above and below a letter do not make it wider: ā is as wide as a.
  return [...line.normalize("NFD").replace(/\p{M}/gu, "")].reduce((sum, letter) => sum + (widths[letter.codePointAt(0)! - 32] ?? 560), 0) / 1000;
}

/** Of all ways to break the words into `count` lines, the one whose longest line is shortest. */
function bestBreak(words: string[], count: number, measure: typeof lineWidth) {
  let best = { lines: [words.join(" ")], longest: Infinity, cost: Infinity };
  const visit = (start: number, lines: string[]) => {
    const left = count - lines.length;
    if (left === 1) {
      const all = [...lines, words.slice(start).join(" ")];
      const longest = Math.max(...all.map((line, index) => measure(line, index === count - 1)));
      const cost = longest + (breaksWell(all) ? 0 : ODD);
      if (cost < best.cost) best = { lines: all, longest, cost };
      return;
    }
    for (let end = start + 1; end <= words.length - left + 1; end += 1) visit(end, [...lines, words.slice(start, end).join(" ")]);
  };
  visit(0, []);
  return best;
}

/** "of", "and" and an open bracket belong to what follows them. */
function breaksWell(lines: string[]) {
  return lines.slice(0, -1).every((line) => !/ (?:of|and)$/.test(line) && line.split("(").length <= line.split(")").length);
}

/** Among many others, in the sky and on posters, a name stands without its "Sri": nearly every one would begin with it. */
export const labelOf = (name: string) => name.replace(/^(?:(?:Sant|Sri|Shri|Shree)\s+)+(?=\p{L})/iu, "");
