/**
 * Which of many readings somebody meets first: on the page of a saint, a place or a tradition, and at the end of a text.
 * Whatever is most about the same comes first, and nothing stands anywhere twice.
 */
import { assorted } from "@/lib/design/assortment";
import type { Around, Echo, Reading, Text, Told } from "./records";

/** A reading, and whom and what it names. */
export type Naming = Reading & Around & { text: Text };

/**
 * What is told about somebody, in the order one meets it: a collection leads, stories and films follow, then other collections
 * and the essays. Whoever is named first in a text is the one it is about, so those texts come before others of their kind.
 * Only the essays end with the nearest: their row has no end (told.tsx), so the last one stands beside the first, and every
 * kind is in sight from the beginning.
 */
export function inTurn(readings: Naming[], what: keyof Around, slug: string): Told[] {
  const place = (reading: Naming) => reading[what].findIndex((named) => named.slug === slug);
  const nearest = (...kinds: Array<Reading["kind"]>) => readings.filter(({ kind }) => kinds.includes(kind)).toSorted((one, other) => place(one) - place(other));
  const [collections, essays] = [nearest("Collection"), nearest("Journal")];
  const before = [...collections.slice(0, 1), ...nearest("Story", "Film"), ...collections.slice(1)];
  return before.length ? [...before, ...essays.toReversed()] : essays;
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
