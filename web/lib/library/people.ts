/**
 * Links the people a text names to their pages, each of them once, where the name comes up for the first time. Nobody has to
 * write these links, and a saint who gets a page tomorrow is linked in every text that already names them.
 *
 * It rather leaves a link out than leads to a namesake. `npm run content:names` lists every link it sets, and
 * content/namesakes.json keeps the few places where a name belongs to somebody else.
 */
import type { Saint } from "./records";

type Person = Pick<Saint, "slug" | "name" | "shortName" | "alsoKnownAs" | "href">;

/** What stands before and after a name without being part of it. Texts leave it out, or say another one. */
const BEFORE = "Śrī|Sri|Shri|Shree|Srila|Srimat|Srimad|Shrimad|Swami|Sant|Saint|108|1008|Param|Pujya|Paramahamsa|Paramahansa|Paramhansa|Mahant|Sadguru|Bhagavan|Bhagawan|Hazrat|Mahatma";
const AFTER = "Ji|ji|Devji|Dev|Garu";
/** What a text may add to a name. It then belongs to the link: “Sri Ramakrishna Paramahamsa”. */
const ADDED = "Maharaj|Baba Maharaj|Paramahamsa|Paramahansa|Acharya|Thakura?|Swami";
/** What may stand beside a name in a sentence. Any other word with a capital makes it somebody or something else: “the Ramakrishna Mission”. */
const BESIDE = new Set([...`${BEFORE}|${AFTER}|Maharaj`.split("|"), ..."Lord King Queen Emperor Mother Father Brother Sister Sage Rishi Acharya Pandit Avatar Avadhuta Avadhoota Avadhoot Yogi Yogiraj Siddha Bhakta Bhagat Guru Satguru Mata Ma Baba Babaji Thakur Prabhu Poet Dr Mr Mrs".split(" ")]);
/** Words that begin a sentence, and so have a capital without being a name. */
const COMMON = new Set("A After All Although Among An And Another As At Because Before Both But By Did Does During Even For From He Her Here His How I If In Indeed It Its Just Later Like Many Meanwhile Next No Not Now Of On Once One Only Or Our Perhaps She So Some Soon Still That The Their Then There These They This Those Though Through Thus To Today Together Until We What When Whenever Where While Who Why With Yet You Your".split(" "));
/** Names that so many carry, or that mean God or a place so often, that they say nothing by themselves. */
const ANYBODY = new Set(["The Mother", "Holy Mother", "Divine Mother", ..."Baba Babaji Ma Mata Mataji Maharaj Maharajji Guru Guruji Swami Swamiji Thakur Dada Bapu Mother Amma Samarth Krishna Rama Ram Ramachandra Narayan Narayana Shankar Shiva Siddheshwar Durga Lakshmi Jagannath Ganga Gajanan Bhagavan Goswami Saraswati Avatar Meera Mira Nana Pant Dhruv Shama Upasani".split(" ")]);
/** First names several saints share. In a text one of them belongs to, they mean that one. */
const SHARED = new Set("Bholanath Brahmananda Nityananda Paramananda Pranavananda Ramananda Ramdas Tatya".split(" "));

const LETTER = String.raw`[\p{L}\p{M}\p{N}]`;
/** “S.A.A.Ramaiah” is also written “S. A. A. Ramaiah”. */
const tight = (way: string) => way.replace(/\.\s+/g, ".");
const escaped = (way: string) => way.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`).replaceAll(String.raw`\.`, String.raw`\.\s?`);
const isOneWord = (way: string) => !way.includes(" ");

/** `clear` ones are enough by themselves. The others mean this person only in a text they belong to. */
export type Way = { way: string; clear: boolean };

/** Every way in which texts may say a name: with and without what stands around it. */
export function waysToSay({ name, shortName, alsoKnownAs }: Pick<Person, "name" | "shortName" | "alsoKnownAs">): Way[] {
  const ways = new Map<string, boolean>();
  const add = (way: string, clear: boolean) => { if (way.length > 3 && !ANYBODY.has(way) && /^\p{Lu}/u.test(way)) ways.set(way, ways.get(way) || (clear && !SHARED.has(way))); };
  for (const full of [name, shortName, ...alsoKnownAs]) {
    const whole = full.replace(/\s*\([^)]*\)/g, "").replace(/,.*$/, "").trim(), other = alsoKnownAs.includes(full);
    add(whole, true);
    for (const one of without(whole.replace(/ of \p{Lu}.*$/u, ""), `^(?:${BEFORE})\\s+`)) for (const way of without(one, `\\s+(?:${AFTER})$`)) {
      add(way, !(other && isOneWord(way)));
      // “Namdev” is less than “Namdev Maharaj”: a word that needs the title may be anybody's first name.
      const bare = way.replace(/\s+Maharaj$/, "");
      if (bare !== way) add(bare, !isOneWord(bare));
    }
  }
  return [...ways].map(([way, clear]) => ({ way, clear }));
}

/** The words, and what is left each time one more of these titles is taken away. */
function without(words: string, title: string) {
  const left = [words];
  for (let next; (next = left.at(-1)!.replace(new RegExp(title, "u"), "")) !== left.at(-1); left.push(next));
  return left;
}

export type Named = {
  /** Whose text this is, and whose names mean somebody else in it. */
  not?: string[];
  /** Who belongs to this text. */
  about?: string[];
  /** Everybody who is linked already, for a page with several texts. */
  met?: Set<string>;
};

/** `places` are never people: “Akkalkot” is a town, and part of a name. */
export function linkerFor(people: Person[], places: string[] = []) {
  const said = new Map<string, Array<{ person: Person; clear: boolean }>>();
  for (const person of people) for (const { way, clear } of waysToSay(person)) if (!places.includes(way)) said.set(tight(way), [...(said.get(tight(way)) ?? []), { person, clear }]);
  const all = [...said.keys()].toSorted((one, other) => other.length - one.length || one.localeCompare(other));
  const pattern = new RegExp(`(?<!${LETTER}|[-’'])((?:(?:${BEFORE})\\s+)*?)(${all.map(escaped).join("|")})(?:\\s+(?:${ADDED})|\\s?[Jj]i)?(?!${LETTER}|-)`, "gu");

  return (markdown: string, { not = [], about = [], met = new Set<string>() }: Named = {}) => {
    const hidden = covered(markdown), linked = [...markdown.matchAll(/\]\((?:\/saints\/|saint:)([\w-]+)(?: "[^"]*")?\)/g)].map((match) => ({ slug: match[1], at: match.index }));
    const found = [...hidden.matchAll(pattern)].map((match) => ({ at: match.index, whole: match[0], titles: match[1], way: match[2], who: said.get(tight(match[2]))! }));
    // “Brahmananda”, in a text that tells of Brahmananda Saraswati, is still the same man.
    const isShortFor = (way: string, slug: string) => found.some((other) => other.way.length > way.length && ` ${other.way} `.includes(` ${way} `) && !other.who.some(({ person }) => person.slug === slug));
    let done = "", from = 0;
    for (const { at, whole, titles, way, who } of found) {
      const own = who.filter(({ person }) => about.includes(person.slug));
      const only = own.length === 1 ? own[0] : who.length === 1 && who[0].clear && isTheirs(titles, who[0].person) ? who[0] : undefined;
      if (!only?.person.href) continue;
      const { slug, href } = only.person;
      if (not.includes(slug) || met.has(slug) || isLonger(hidden, at, whole) || isShortFor(way, slug)) continue;
      met.add(slug);
      // Somebody has written a link before, or their portrait stands there with the name.
      if (linked.some((link) => link.slug === slug && link.at < at)) continue;
      done += `${markdown.slice(from, at)}[${whole}](${href})`;
      from = at + whole.length;
    }
    return done + markdown.slice(from);
  };
}

/** “Swami Ramakrishnananda” is not Bhagavan Ramakrishnananda: nobody calls somebody a Swami who is none. */
const isTheirs = (titles: string, { name, shortName, alsoKnownAs }: Person) => !/\bSwami\b/.test(titles) || [name, shortName, ...alsoKnownAs].some((one) => /\bSwami\b/.test(one));

/** The same text with everything blanked out in which nobody is linked: headings, quotations, titles in italics, links, pictures. */
const covered = (markdown: string) =>
  markdown
    .replace(/^[ \t]*(?:#|>|\|).*$/gm, blank)
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, blank)
    .replace(/(?<![*\\])\*(?![*\s])[^*\n]+\*(?!\*)/g, blank)
    .replace(/“[^”\n]*(?:”|$)/gm, blank);
const blank = (part: string) => " ".repeat(part.length);

/** Whether a word beside it makes it a longer name, which belongs to somebody else, to a place, an order or a book. */
function isLonger(text: string, at: number, whole: string) {
  const before = /([\p{L}\p{M}’.]+) $/u.exec(text.slice(Math.max(0, at - 40), at))?.[1], after = /^ ([\p{L}\p{M}]+)/u.exec(text.slice(at + whole.length, at + whole.length + 40))?.[1];
  const isName = (word?: string) => word !== undefined && /^\p{Lu}/u.test(word) && !word.endsWith(".") && !BESIDE.has(word) && !COMMON.has(word);
  return isName(before) || isName(after) || /^(?:tradition|lineage|order|mission|movement|mantra)$/.test(after ?? "");
}
