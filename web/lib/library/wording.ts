/**
 * Many texts of the archive were written for Instagram, and some lean on what stood around them there: "check back tomorrow to
 * learn more about her husband". content/editorial/wording.json says how such words read here, and how a few captions do that tell
 * what the team has taken out of the life. The archive stays as it was pulled. Once hindusaints.org says something else in that
 * place, the site shows it as it is, and content:check says which entry is old.
 */
import type { ArchivePost, ArchiveSaint, Wording } from "./schema";

type Told = Pick<ArchiveSaint, "slug" | "name" | "sortName" | "summary" | "life">;
type OfSaint = Extract<Wording, { saint: string }>;
type OfPost = Extract<Wording, { post: string }>;
const isOfSaint = (change: Wording): change is OfSaint => "saint" in change;
const isOfPost = (change: Wording): change is OfPost => "post" in change;

/** Whether the words still stand in the text, and only once. A spelling that changes everywhere has to stand in the name. */
export const fits = (saint: Told, { in: part, from }: OfSaint) => (part === "everywhere" ? saint.name.includes(from) : hasOnce(saint[part], from));
export const fitsBelow = ({ caption }: Pick<ArchivePost, "caption">, { from }: OfPost) => hasOnce(caption, from);
const hasOnce = (text: string | undefined, words: string) => text?.split(words).length === 2;

function changed<T extends Told>(saint: T, { in: part, from, to }: OfSaint): T {
  if (part !== "everywhere") return { ...saint, [part]: saint[part]!.replace(from, () => to) };
  const spelled = (text: string) => text.replaceAll(from, () => to);
  return { ...saint, name: spelled(saint.name), sortName: spelled(saint.sortName), summary: saint.summary && spelled(saint.summary), life: saint.life && spelled(saint.life) };
}

export const reworded = <T extends Told>(saints: T[], wording: Wording[]): T[] =>
  saints.map((saint) => wording
    .filter(isOfSaint)
    .filter((change) => change.saint === saint.slug)
    .reduce((told, change) => (fits(told, change) ? changed(told, change) : told), saint));

export const rewordedBelow = <T extends Pick<ArchivePost, "id" | "caption">>(posts: T[], wording: Wording[]): T[] =>
  posts.map((post) => wording
    .filter(isOfPost)
    .filter((change) => change.post === post.id)
    .reduce((told, change) => (fitsBelow(told, change) ? { ...told, caption: told.caption.replace(change.from, () => change.to) } : told), post));
