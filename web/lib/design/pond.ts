/**
 * The Lotus Pond: whom each lotus stands for and where it lies, in percent of the water, across and down. First on a screen
 * that is wider than high, then on a phone. Everybody here has a photograph, and words with a source.
 */
export type OnWater = { wide: readonly [x: number, y: number]; tall: readonly [x: number, y: number] };

const PEOPLE: Array<OnWater & { slug: string }> = [
  { slug: "sri-paramahansa-ramakrishna-2", wide: [7, 3], tall: [13, 4] },
  { slug: "sri-sarada-devi", wide: [26.5, -4], tall: [45, -3] },
  { slug: "sri-anandamoyi-ma", wide: [49.5, 12], tall: [81, 6] },
  { slug: "sri-lahiri-mahasaya", wide: [72, -3], tall: [33, 17] },
  { slug: "sri-hazrat-babajan", wide: [90, 9], tall: [63, 24] },
  { slug: "sri-gondavalekar-maharaj", wide: [16, 36], tall: [9, 31] },
  { slug: "sri-swami-vivekananda", wide: [37, 31], tall: [40, 40] },
  { slug: "sri-meher-baba", wide: [62.5, 36], tall: [89, 36] },
  { slug: "sri-ramani-mohan-chakrabarti-later-bholanath", wide: [83, 42], tall: [21, 54] },
  { slug: "sri-sitaramdas-omkarnath", wide: [2, 60], tall: [65, 52] },
  { slug: "sri-upasani-maharaj", wide: [27.5, 66], tall: [7, 76] },
  { slug: "sri-shirdi-sai-baba", wide: [49, 60], tall: [43, 68] },
  { slug: "sri-swami-kaleshwar", wide: [72.5, 69], tall: [85, 67] },
  { slug: "sri-vijay-krishna-goswami", wide: [97, 70], tall: [27, 91] },
  { slug: "sri-narayan-maharaj-2", wide: [37, 91], tall: [69, 86] },
  { slug: "sri-sathya-sai-baba", wide: [61.5, 93], tall: [50, 104] }
];

export type Hue = "pink" | "white";
export type Form = "bud" | "half" | "open";
export type Flower = OnWater & {
  slug: string;
  hue: Hue;
  form: Form;
  /** The leaf below it, 0 to 5. One in three has none. */
  leaf?: number;
  /** Its size against the others. Water nearer to the eye lies lower on the page. */
  near: number;
};

const HUES: Hue[] = ["pink", "pink", "white", "pink", "white"];
const GROWTH = [1, 0.9, 1.08, 0.96];

/** No two neighbours are alike. */
export const FLOWERS: Flower[] = PEOPLE.map((person, place) => {
  const form = (place * 5 + 2) % 7;
  return {
    ...person,
    hue: HUES[place % HUES.length],
    form: form < 2 ? "bud" : form < 6 ? "half" : "open",
    leaf: place % 3 ? place % 6 : undefined,
    near: Number(((0.78 + 0.0036 * person.wide[1]) * GROWTH[place % GROWTH.length]).toFixed(3))
  };
});

/** Leaves without a flower. */
export const LEAVES: Array<OnWater & { leaf: number; near: number }> = ([
  [39, 9, 10, 18, 4], [61, 14, 65, 37, 2], [27.5, 49, 25, 37, 5], [50, 38, 44, 54, 0], [72, 49, 93, 52, 1], [13, 80, 24, 73, 3], [61, 75, 66, 68, 4], [82, 90, 90, 87, 0], [94, 38, 88, 19, 5]
] as const).map(([x, y, tallX, tallY, leaf]) => ({ wide: [x, y], tall: [tallX, tallY], leaf, near: Number((0.72 + y / 170).toFixed(2)) }));
