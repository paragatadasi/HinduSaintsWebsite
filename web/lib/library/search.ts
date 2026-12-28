/**
 * Finds people, places and texts by the words somebody remembers. Names of saints are written in many ways, so
 * "Anandamai", "Rāmakṛṣṇa" and "ramkrishna" have to lead to the same people as the spelling of the archive.
 */
export type Findable = {
  title: string;
  /** Other names, spellings and titles. They count almost as much as the name. */
  names?: string[];
  /** Places, traditions, people: what it has to do with. */
  about?: string[];
  /** The whole text, for a word that stands only there. */
  text?: string;
};

export type Found<T extends Findable> = T & {
  /** The sentence the words were found in, when the name alone does not explain the match. */
  excerpt?: string;
};

type Prepared<T> = { item: T; title: string[]; names: string[][]; about: string[]; text: string };

const WORTH = { title: 100, names: 80, about: 40, text: 10 };

export function prepare<T extends Findable>(items: T[]): Prepared<T>[] {
  return items.map((item) => ({
    item,
    title: wordsOf(item.title),
    names: (item.names ?? []).map(wordsOf),
    about: (item.about ?? []).flatMap(wordsOf),
    text: ` ${wordsOf(item.text ?? "").join(" ")} `
  }));
}

/** Everything that holds all of the words, best first. Of two equally good ones, the one that came first in `items`. */
export function find<T extends Findable>(shelf: Prepared<T>[], question: string, most = 60): Found<T>[] {
  const words = wordsOf(question.slice(0, 120)).slice(0, 8);
  if (!words.length) return [];
  return shelf
    .flatMap((entry) => {
      const worths = words.map((word) => worthOf(entry, word));
      if (worths.includes(0)) return [];
      const said = Math.max(saidOf(entry.title, words), 0.8 * Math.max(0, ...entry.names.map((name) => saidOf(name, words))));
      return { entry, worth: worths.reduce((sum, worth) => sum + worth, 0) / words.length + said * 60, onlyInText: Math.min(...worths) <= WORTH.text };
    })
    .toSorted((left, right) => right.worth - left.worth)
    .slice(0, most)
    .map(({ entry: { item }, onlyInText }) => ({ ...item, excerpt: onlyInText ? excerptOf(item.text ?? "", words) : undefined }));
}

/**
 * How much of a name the question says. "Shirdi" means the village, then the saint of that name, and only then a longer title
 * that mentions it. A word that was only begun counts half, so "Ramana" leads to him and not to Ramanuja.
 */
const saidOf = (name: string[], words: string[]) =>
  name.reduce((sum, word) => sum + (words.includes(word) ? 1 : words.some((start) => word.startsWith(start)) ? 0.5 : 0), 0) / (name.length || 1);

function worthOf({ title, names, about, text }: Prepared<unknown>, word: string) {
  for (const [field, worth] of [[title, WORTH.title], [names.flat(), WORTH.names], [about, WORTH.about]] as const) {
    if (field.includes(word)) return worth;
    if (field.some((other) => other.startsWith(word))) return worth * 0.8;
    // From five letters on, one of them may be wrong.
    if (word.length > 4 && field.some((other) => almost(other, word))) return worth * 0.5;
  }
  return word.length > 2 && text.includes(short(word) ? ` ${word} ` : ` ${word}`) ? WORTH.text : 0;
}

/** In a whole text a short word has to stand alone. Otherwise "homa" would find everybody who left home. */
const short = (word: string) => word.length < 4;

/** Words as they sound: without marks, honorifics, and the letters every spelling treats differently. */
export function wordsOf(text: string): string[] {
  const plain = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’']s\b/g, "").replace(/[’']/g, "");
  const words = plain.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const names = words.filter((word) => !/^(?:sri|shri|shree|sree|the|of|and|a|an|in)$/.test(word));
  return (names.length ? names : words).map(soundOf);
}

const soundOf = (word: string) =>
  word.replace(/sh|ś|ṣ/g, "s").replace(/w/g, "v").replace(/ee|ii/g, "i").replace(/oo|uu/g, "u").replace(/aa/g, "a").replace(/([bcdgjkpt])h/g, "$1")
    .replace(/(.)\1/g, "$1").replace(/(?<=[a-z]{3})a$/, "").replace(/ama/g, "am").replace(/ay/g, "ai").replace(/y/g, "i");

/** One letter more, one less, or another one. */
function almost(one: string, other: string) {
  if (Math.abs(one.length - other.length) > 1) return false;
  let at = 0;
  while (at < one.length && one[at] === other[at]) at += 1;
  const [rest, asked] = [one.slice(at), other.slice(at)];
  return rest.slice(1) === asked.slice(1) || rest === asked.slice(1) || rest.slice(1) === asked;
}

/** The first sentence with all of the words, or else the one with most of them. */
function excerptOf(text: string, words: string[]) {
  let [best, most]: [string | undefined, number] = [undefined, 0];
  for (const sentence of text.match(/[^.!?\n]+[.!?]*[”’")]*/g) ?? []) {
    const own = wordsOf(sentence);
    const held = words.filter((asked) => own.some((word) => (short(asked) ? word === asked : word.startsWith(asked)))).length;
    if (held > most) [best, most] = [sentence.trim(), held];
    if (most === words.length) break;
  }
  return best && best.length > 180 ? `${best.slice(0, best.lastIndexOf(" ", 176))} …` : best;
}
