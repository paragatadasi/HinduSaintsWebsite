/**
 * The line of lives: every life is a stroke from its first year to its last, above a ruled line of years. It is drawn from
 * these years alone, begins and ends with them, and stays readable from twenty lives to a thousand.
 *
 * A position on the line counts in years. 0 stands before the first of them and means all eras.
 */
import type { Life } from "./years";

/** A part of the line in which the years follow each other. */
type Stretch = { from: number; to: number; /** Where it begins. */ at: number };
type Stroke = { at: number; long: number; row: number };

export type LivesDrawing = {
  length: number;
  rows: number;
  /** One for each life with a year, in the order they were given. */
  strokes: Array<Stroke | undefined>;
  stretches: Stretch[];
  /** The small ticks, and one for each century. */
  ticks: { small: number[]; large: number[] };
  /** The names below the line, each in the middle of its century. */
  centuries: Array<{ century: number; at: number }>;
};

/** Two lives in one row keep as many years between them, or they would look like one. */
const AIR = 9;
/** Where nobody is known to have lived for longer than this, the line is folded. A fold is as wide as so many years. */
const EMPTY = 150;
const FOLD = 24;
/** A century is named when more than a third of it is on the line, and names keep their distance on a phone. */
const THIRD = 33;
const APART = 1 / 11;

export function drawLives(lives: Life[]): LivesDrawing {
  const known = lives.filter(isDated).toSorted((one, other) => one.from - other.from || one.to - other.to);
  if (!known.length) return { length: 0, rows: 0, strokes: lives.map(() => undefined), stretches: [], ticks: { small: [], large: [] }, centuries: [] };
  const stretches = stretchesOf(known);
  const last = stretches.at(-1)!;
  const length = last.at + last.to - last.from;

  /** The last year in every row. A life goes into the first row that has room for it. */
  const ends: number[] = [];
  const rowOf = new Map(known.map((life) => {
    const free = ends.findIndex((end) => end + AIR < life.from);
    const row = free < 0 ? ends.length : free;
    ends[row] = life.to;
    return [life as Life, row];
  }));

  const years = stretches.reduce((sum, { from, to }) => sum + to - from, 0);
  const small = years <= 700 ? 10 : years <= 1400 ? 25 : 50;
  return {
    length,
    rows: ends.length,
    strokes: lives.map((life) => (isDated(life) ? { at: positionOf(stretches, life.from), long: life.to - life.from, row: rowOf.get(life)! } : undefined)),
    stretches,
    ticks: { small: every(stretches, small), large: every(stretches, 100) },
    centuries: centuriesOf(stretches, length)
  };
}

export function positionOf(stretches: Stretch[], year: number) {
  const { from, at } = stretches.findLast((stretch) => stretch.from <= year) ?? stretches[0];
  return at + year - from;
}

/** The year at a position, or none for all eras. Inside a fold it is the next one in the direction somebody goes. */
export function yearAt(stretches: Stretch[], position: number, before = 0): number | undefined {
  if (position < stretches[0].at) return undefined;
  const index = stretches.findLastIndex(({ at }) => at <= position);
  const { from, to, at } = stretches[index];
  const year = from + position - at;
  if (year <= to) return year;
  return position > before && stretches[index + 1] ? stretches[index + 1].from : to;
}

export const isOnLine = ({ stretches }: LivesDrawing, year: number) => stretches.some(({ from, to }) => from <= year && year <= to);

const isDated = (life: Life): life is Required<Life> => life.from !== undefined && life.to !== undefined;

/** Begins with a round half century, and ends with the last year there is. */
function stretchesOf(lives: Required<Life>[]): Stretch[] {
  const stretches: Stretch[] = [];
  for (const { from, to } of lives) {
    const open = stretches.at(-1);
    if (open && from - open.to <= EMPTY) {
      open.to = Math.max(open.to, to);
      continue;
    }
    if (open) open.to = Math.ceil(open.to / 50) * 50;
    const begin = Math.floor(from / 50) * 50;
    stretches.push({ from: begin, to, at: open ? open.at + open.to - open.from + FOLD : 1 });
  }
  return stretches;
}

/** The positions of all years that can be divided by a number. */
const every = (stretches: Stretch[], step: number) => stretches.flatMap(({ from, to, at }) => {
  const first = Math.ceil(from / step) * step;
  return Array.from({ length: Math.max(0, Math.floor((to - first) / step) + 1) }, (_, index) => at + first - from + index * step);
});

/** 15 is the 15th century, −6 the 6th before the common era, and there is none between −1 and 1. Counted from the end, because most lived there. */
function centuriesOf(stretches: Stretch[], length: number) {
  const named: Array<{ century: number; at: number }> = [];
  for (const { from, to, at } of stretches.toReversed()) {
    for (let end = Math.ceil(to / 100) * 100; end > from; end -= 100) {
      const [first, last] = [Math.max(from, end - 100), Math.min(to, end)];
      const middle = at + (first + last) / 2 - from;
      if (last - first > THIRD && (named.at(-1)?.at ?? Infinity) - middle >= APART * length) named.push({ century: end > 0 ? end / 100 : end / 100 - 1, at: middle });
    }
  }
  return named.toReversed();
}
