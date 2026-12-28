/**
 * Where somebody stands on the timeline: once, in the century of their samadhi. It counts as the archive has it, whether
 * exact, approximate ("c. 1547") or only a century ("15th century"). A birth decides nothing: whoever has no recorded samadhi
 * stands among the undated.
 */
import type { DateOf } from "@/lib/library/records";

type Life = { born?: DateOf; samadhi?: DateOf };

export type CenturyRow<T> = {
  /** 19 is the 19th century, −6 the 6th before the common era. Absent for the undated. */
  century?: number;
  saints: T[];
};

/** Everybody once: the centuries from the oldest to the newest, and the undated after them. */
export function byCentury<T extends Life>(saints: T[]): CenturyRow<T>[] {
  const rows = new Map<number | undefined, T[]>();
  for (const saint of saints.toSorted(inTime)) {
    const century = centuryOf(saint.samadhi);
    rows.set(century, [...(rows.get(century) ?? []), saint]);
  }
  return [...rows].map(([century, here]) => ({ century, saints: here }));
}

/** In the order in which they left. Among the undated those come first whose birth is known. */
const inTime = (one: Life, other: Life) => earlier(one.samadhi, other.samadhi) || earlier(one.born, other.born);

function earlier(one?: DateOf, other?: DateOf) {
  const [first = Infinity, second = Infinity] = [yearIn(one), yearIn(other)];
  return first === second ? 0 : first - second;
}

/** 1900 still belongs to the 19th century, 1901 to the 20th. There was no century 0, as there was no year 0. */
export function centuryOf(date?: DateOf) {
  const year = yearIn(date);
  return year && (year > 0 ? Math.ceil(year / 100) : Math.floor(year / 100));
}

/** Where the archive only knows "15th century" or "early 1600s", the first year of that century stands for it. */
function yearIn({ text, year }: DateOf = { text: "" }) {
  const [, century, hundred] = /(\d{1,2})(?:st|nd|rd|th) century|\b(\d{1,2})00s/i.exec(text) ?? [];
  return year ?? (century ? Number(century) * 100 - 99 : hundred ? Number(hundred) * 100 + 1 : undefined);
}

/** 15 is "15" and "th", 21 is "21" and "st". */
export const ordinalOf = (century: number) => ({ number: Math.abs(century), ending: ENDINGS[ORDINAL.select(Math.abs(century)) as keyof typeof ENDINGS] });
const ORDINAL = new Intl.PluralRules("en", { type: "ordinal" });
const ENDINGS = { one: "st", two: "nd", few: "rd", other: "th" };
