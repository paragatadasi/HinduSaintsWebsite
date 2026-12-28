/**
 * The Lotus Pond: where a lotus can lie, in percent of the water, across and down. First on a screen that is wider than high,
 * then on a phone. Whose lotus it is comes from the library: everybody who can be sat with (lib/library/sitting.ts).
 */
export type OnWater = { wide: readonly [x: number, y: number]; tall: readonly [x: number, y: number] };

export const PLACES: OnWater[] = [
  { wide: [7, 3], tall: [13, 4] },
  { wide: [26.5, -4], tall: [45, -3] },
  { wide: [49.5, 12], tall: [81, 6] },
  { wide: [72, -3], tall: [33, 17] },
  { wide: [90, 9], tall: [63, 24] },
  { wide: [16, 36], tall: [9, 31] },
  { wide: [37, 31], tall: [40, 40] },
  { wide: [62.5, 36], tall: [89, 36] },
  { wide: [83, 42], tall: [21, 54] },
  { wide: [2, 60], tall: [65, 52] },
  { wide: [27.5, 66], tall: [7, 76] },
  { wide: [49, 60], tall: [43, 68] },
  { wide: [72.5, 69], tall: [85, 67] },
  { wide: [97, 70], tall: [27, 91] },
  { wide: [37, 91], tall: [69, 86] },
  { wide: [61.5, 93], tall: [50, 104] }
];

export type Hue = "pink" | "white";
export type Form = "bud" | "half" | "open";
export type Flower = OnWater & {
  hue: Hue;
  form: Form;
  /** The leaf below it, 0 to 5. One in three has none. */
  leaf?: number;
  /** Its size against the others. Water nearer to the eye lies lower on the page. */
  near: number;
};

const HUES: Hue[] = ["pink", "pink", "white", "pink", "white"];
const GROWTH = [1, 0.9, 1.08, 0.96];

/**
 * A lotus for each of them. More people than places take turns: every turn shows others, about as many as the one before, and
 * nobody twice. Fewer than places lie over the whole water. A lotus belongs to its person, so no two neighbours are alike, and
 * the next turn does not look like the last one.
 */
export function flowersFor<Person extends object>(people: Person[]): Array<Array<Person & Flower>> {
  const turns = Math.ceil(people.length / PLACES.length);
  const each = Math.ceil(people.length / turns);
  return Array.from({ length: turns }, (_, turn) => people.slice(turn * each, (turn + 1) * each).map((person, at, { length }) => {
    const place = Math.floor((at * PLACES.length) / length), own = turn * each + at, form = (own * 5 + 2) % 7;
    return {
      ...person,
      ...PLACES[place],
      hue: HUES[own % HUES.length],
      form: form < 2 ? "bud" : form < 6 ? "half" : "open",
      leaf: own % 3 ? own % 6 : undefined,
      near: Number(((0.78 + 0.0036 * PLACES[place].wide[1]) * GROWTH[place % GROWTH.length]).toFixed(3))
    };
  }));
}

/** Leaves without a flower. */
export const LEAVES: Array<OnWater & { leaf: number; near: number }> = ([
  [39, 9, 10, 18, 4], [61, 14, 65, 37, 2], [27.5, 49, 25, 37, 5], [50, 38, 44, 54, 0], [72, 49, 93, 52, 1], [13, 80, 24, 73, 3], [61, 75, 66, 68, 4], [82, 90, 90, 87, 0], [94, 38, 88, 19, 5]
] as const).map(([x, y, tallX, tallY, leaf]) => ({ wide: [x, y], tall: [tallX, tallY], leaf, near: Number((0.72 + y / 170).toFixed(2)) }));
