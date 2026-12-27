/**
 * Many texts of the archive were written for Instagram, and some lean on what stood around them there: "check back tomorrow to
 * learn more about her husband". content/editorial/wording.json says how such words read here. The archive stays as it was pulled.
 * Once hindusaints.org says something else in that place, the site shows it as it is, and content:check says which entry is old.
 */
import type { ArchiveSaint, Wording } from "./schema";

type Told = Pick<ArchiveSaint, "slug" | "summary" | "life">;

/** Whether the words still stand in the text, and only once. */
export const fits = (saint: Told, { in: part, from }: Wording) => saint[part]?.split(from).length === 2;

export const reworded = <T extends Told>(saints: T[], wording: Wording[]): T[] =>
  saints.map((saint) => wording
    .filter((change) => change.saint === saint.slug)
    .reduce((told, change) => (fits(told, change) ? { ...told, [change.in]: told[change.in]!.replace(change.from, () => change.to) } : told), saint));
