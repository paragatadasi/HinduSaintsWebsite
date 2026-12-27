/**
 * Which of many readings somebody meets first: on the page of a saint, a place or a tradition, and at the end of a text.
 * Whatever is most about the same comes first, and nothing stands anywhere twice.
 */
import { assorted } from "@/lib/design/assortment";
import type { Around, Echo, Reading, Text, Told } from "./records";

/** A reading, and whom and what it names. */
export type Naming = Reading & Around & { text: Text };

/**
 * Two readings to begin with, and the rest. A collection leads, a story or a film follows. An essay leads only where there
 * is neither. Whoever is named first in a text is the one it is about, so those texts come before the others.
 */
export function toBeginWith(readings: Naming[], what: keyof Around, slug: string): Told {
  const place = (reading: Naming) => reading[what].findIndex((named) => named.slug === slug);
  const nearest = (...kinds: Array<Reading["kind"]>) => readings.filter(({ kind }) => kinds.includes(kind)).toSorted((one, other) => place(one) - place(other));
  const [collections, told] = [nearest("Collection"), [...nearest("Story", "Film"), ...nearest("Journal")]];
  const first = [...collections.slice(0, 1), ...told, ...collections.slice(1)].slice(0, 2);
  return { first, rest: [...collections, ...told].filter((reading) => !first.includes(reading)) };
}

type Related = Naming & { collections: Reading[]; echoes: Echo[] };

/** How much one text has to do with another. A person both tell of counts most. */
const WORTH = { saint: 5, collection: 4, place: 2, tradition: 2 };

/**
 * The row "More like this": texts that have something in common with this one, those with most of it first, and then others,
 * the same kind before any other. The colours are mixed within both groups, so nobody loses the place a text belongs to. Its
 * echoes stand above the row (components/shelves/echoes.tsx), so they are not in it.
 */
export function moreLike(reading: Related, all: Related[], most = 10): Reading[] {
  const inCommon = (one: Array<{ href?: string; slug: string }>, other: Array<{ slug: string }>) => one.filter(({ slug }) => other.some((record) => record.slug === slug)).length;
  const worth = (other: Related) =>
    WORTH.saint * inCommon(reading.saints, other.saints) +
    WORTH.collection * inCommon(reading.collections, other.collections) +
    WORTH.place * inCommon(reading.places, other.places) +
    WORTH.tradition * inCommon(reading.traditions, other.traditions);
  const above = [reading, ...reading.echoes.map((echo) => echo.reading)].map(({ href }) => href);
  const others = all.filter(({ href }) => !above.includes(href)).map((other) => ({ other, worth: worth(other), same: Number(other.kind === reading.kind) }));
  const related = others.filter((one) => one.worth).toSorted((one, other) => other.worth - one.worth || other.same - one.same);
  const rest = others.filter((one) => !one.worth).toSorted((one, other) => other.same - one.same);
  const row = [...related, ...rest].slice(0, most);
  return [row.filter((one) => one.worth), row.filter((one) => !one.worth)].flatMap((group) => assorted(group.map(({ other }) => other)));
}
