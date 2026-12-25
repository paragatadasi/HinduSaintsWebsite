/**
 * Where a life stands on the timeline: in every century between its two dates. Of somebody with one date only that one
 * century is known, and somebody without any has a row of their own.
 */
import type { DateOf } from "@/lib/library/records";

type Life = { born?: DateOf; samadhi?: DateOf };

export type CenturyRow<T> = {
  /** 19 is the 19th century, −6 the 6th before the common era. Absent for everybody without a date. */
  century?: number;
  saints: T[];
};

/** The rows of the timeline, the oldest first. Inside a row people stand in the order in which their lives began. */
export function byCentury<T extends Life>(saints: T[]): CenturyRow<T>[] {
  const lives = inTime(saints).map((saint) => ({ saint, centuries: centuriesOf(saint) }));
  const centuries = [...new Set(lives.flatMap((life) => life.centuries))].toSorted((left, right) => left - right);
  const undated = lives.filter((life) => !life.centuries.length).map(({ saint }) => saint);
  return [
    ...centuries.map((century) => ({ century, saints: lives.filter((life) => life.centuries.includes(century)).map(({ saint }) => saint) })),
    ...(undated.length ? [{ saints: undated }] : [])
  ];
}

/** Everybody in the order in which their lives began, as far as it is known. Whoever has no date comes last. */
export const inTime = <T extends Life>(saints: T[]) => saints.toSorted((left, right) => (yearsOf(left)[0] ?? Infinity) - (yearsOf(right)[0] ?? Infinity) || 0);

export function centuriesOf(life: Life): number[] {
  const years = yearsOf(life);
  if (!years.length) return [];
  const [first, last] = [Math.min(...years), Math.max(...years)].map(centuryOf);
  // There was no century 0, as there was no year 0.
  return Array.from({ length: last - first + 1 }, (_, index) => first + index).filter(Boolean);
}

/** 1900 still belongs to the 19th century, 1901 to the 20th. */
const centuryOf = (year: number) => (year > 0 ? Math.ceil(year / 100) : Math.floor(year / 100));

const yearsOf = ({ born, samadhi }: Life) => [born, samadhi].flatMap((date) => (date && yearIn(date)) ?? []);

/** Where the archive only knows "15th century" or "early 1600s", the first year of that century stands for it. */
function yearIn({ text, year }: DateOf) {
  const [, century, hundred] = /(\d{1,2})(?:st|nd|rd|th) century|\b(\d{1,2})00s/i.exec(text) ?? [];
  return year ?? (century ? Number(century) * 100 - 99 : hundred ? Number(hundred) * 100 + 1 : undefined);
}

/** 15 is "15" and "th", 21 is "21" and "st". */
export const ordinalOf = (century: number) => ({ number: Math.abs(century), ending: ENDINGS[ORDINAL.select(Math.abs(century)) as keyof typeof ENDINGS] });
const ORDINAL = new Intl.PluralRules("en", { type: "ordinal" });
const ENDINGS = { one: "st", two: "nd", few: "rd", other: "th" };
