/**
 * Many texts of the archive were written for Instagram, and some lean on what stood around them there: "check back tomorrow to
 * learn more about her husband". content/editorial/wording.json says how such words read here, and how a few captions do that tell
 * what the team has taken out of the life. The archive stays as it was pulled. Once hindusaints.org says something else in that
 * place, the site shows it as it is, and content:check says which entry is old.
 *
 * It also names a few people whom the archive writes now this way and now that. Theirs changes in all of its texts.
 */
import type { ArchivePost, ArchiveSaint, Wording } from "./schema";

type Told = Pick<ArchiveSaint, "slug" | "name" | "summary" | "life">;
type OfSaint = Extract<Wording, { saint: string }>;
type OfPost = Extract<Wording, { post: string }>;
type OfName = Extract<Wording, { name: string }>;
const isOfSaint = (change: Wording): change is OfSaint => "saint" in change;
const isOfPost = (change: Wording): change is OfPost => "post" in change;
const isOfName = (change: Wording): change is OfName => "name" in change;

/** Whether the words still stand in the text, and only once. */
export const fits = (saint: Told, { in: part, from }: OfSaint) => hasOnce(saint[part], from);
export const fitsBelow = ({ caption }: Pick<ArchivePost, "caption">, { from }: OfPost) => hasOnce(caption, from);
const hasOnce = (text: string | undefined, words: string) => text?.split(words).length === 2;

/** Everything a record says, with its names as the team writes them: the descriptions of its pictures, too. */
function spelled<T>(record: T, wording: Wording[]): T {
  const names = wording.filter(isOfName).flatMap(({ name, not }) => not.map((other) => [other, name] as const));
  const text = JSON.stringify(record);
  if (!names.some(([other]) => text.includes(other))) return record;
  return JSON.parse(text, (_, value: unknown) => (typeof value === "string" ? names.reduce((read, [other, name]) => read.replaceAll(other, () => name), value) : value)) as T;
}

export const reworded = <T extends Told>(saints: T[], wording: Wording[]): T[] =>
  saints.map((saint) => spelled(wording
    .filter(isOfSaint)
    .filter((change) => change.saint === saint.slug)
    .reduce((told, change) => (fits(told, change) ? { ...told, [change.in]: told[change.in]!.replace(change.from, () => change.to) } : told), saint), wording));

export const rewordedBelow = <T extends Pick<ArchivePost, "id" | "caption">>(posts: T[], wording: Wording[]): T[] =>
  posts.map((post) => spelled(wording
    .filter(isOfPost)
    .filter((change) => change.post === post.id)
    .reduce((told, change) => (fitsBelow(told, change) ? { ...told, caption: told.caption.replace(change.from, () => change.to) } : told), post), wording));
