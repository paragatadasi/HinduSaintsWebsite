/**
 * Many texts of the archive were written for Instagram, and some lean on what stood around them there: "check back tomorrow to
 * learn more about her husband". content/editorial/wording.json says how such words read here. The archive stays as it was pulled.
 * Once hindusaints.org says something else in that place, the site shows it as it is, and content:check says which entry is old.
 */
import type { ArchiveSaint, Wording } from "./schema";

type Told = Pick<ArchiveSaint, "slug" | "name" | "sortName" | "summary" | "life">;

/** Whether the words still stand in the text, and only once. A spelling that changes everywhere has to stand in the name. */
export const fits = (saint: Told, { in: part, from }: Wording) => (part === "everywhere" ? saint.name.includes(from) : saint[part]?.split(from).length === 2);

function changed<T extends Told>(saint: T, { in: part, from, to }: Wording): T {
  if (part !== "everywhere") return { ...saint, [part]: saint[part]!.replace(from, () => to) };
  const spelled = (text: string) => text.replaceAll(from, () => to);
  return { ...saint, name: spelled(saint.name), sortName: spelled(saint.sortName), summary: saint.summary && spelled(saint.summary), life: saint.life && spelled(saint.life) };
}

export const reworded = <T extends Told>(saints: T[], wording: Wording[]): T[] =>
  saints.map((saint) => wording
    .filter((change) => change.saint === saint.slug)
    .reduce((told, change) => (fits(told, change) ? changed(told, change) : told), saint));
