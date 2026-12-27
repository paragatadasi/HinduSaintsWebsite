/**
 * Lists every link to a saint in every text, those somebody wrote and those the site sets by itself (lib/library/people.ts).
 * Read it after new texts or new saints: a name can belong to somebody else. `npm run content:names`, or with a part of an
 * address or a name: `npm run content:names -- vivekananda`
 */
import { buildLibrary, profileOf } from "../lib/library/build";

const library = buildLibrary(true), only = process.argv[2] ?? "";
const texts = [
  ...[library.stories, library.essays, library.collections, library.places, library.traditions, library.pilgrimages].flatMap((shelf) => [...shelf.values()].flatMap(({ href, text }) => (text ? [{ href, markdown: text.markdown }] : []))),
  ...[...library.pilgrimages.values()].flatMap(({ href, stops }) => stops.map((stop) => ({ href: `${href}#${stop.slug}`, markdown: stop.text.markdown }))),
  ...[...library.saints.keys()].flatMap((slug) => { const { href, life } = profileOf(library, slug) ?? {}; return href && life ? [{ href, markdown: life.markdown }] : []; })
];
const plain = (words: string) => words.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ");
let count = 0;
for (const { href, markdown } of texts) {
  for (const { 0: link, 1: words, 2: slug, index } of markdown.matchAll(/(?<!!)\[([^\]]+)\]\(\/saints\/([\w-]+)\)/g)) {
    const line = `${href} → ${slug}\n    …${plain(markdown.slice(0, index)).slice(-50)}⟦${words}⟧${plain(markdown.slice(index + link.length)).slice(0, 50)}…`;
    if (line.toLowerCase().includes(only.toLowerCase())) { count++; console.log(line); }
  }
}
console.log(`\n${count} links in ${texts.length} texts`);
