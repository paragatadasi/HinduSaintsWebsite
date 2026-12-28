/**
 * What the two pilgrimages look like. Each of them is one long walk through a painted land that passes through a whole day,
 * with a place at every hour. The first scene is the one somebody pressed on Home or on Experiences, and the last page comes
 * back to it. Here is what stands where; how somebody walks is in lib/design/road.ts and app/experiences/[slug]/.
 *
 * The land is an invitation, not a survey. The temples are simple prints of the real ones, the forests are free.
 */
import type { Ground, Pigment, PosterGround } from "@/lib/library/schema";
import { between, GUESTS, orbIn, poseIn, sceneAt, type Layer, type Pose, type View } from "./landscape";

type Art = `/art/${string}`;

/** One place on the way, at its hour of the day. */
export type Place = {
  /** The sky above and below. */
  sky: [above: string, below: string];
  /** The disc in it, */
  orb: string;
  /** and how many of the stars are out, from 0 to 1. */
  stars?: number;
  /** Whose inks its words are written in. They lie on the painted sky itself, so a test measures whether they can be read. */
  ground: Ground | PosterGround;
  /** Its bands of land in public/art/land/: far away, what the place stands on, and right before the eye. */
  land: [far: string, soil: string, front: string];
  /** How much lower the far band lies than elsewhere. */
  low?: number;
  /** The open door of a temple, as parts of its drawing: its middle, from the left and from the ground, its width and its height. */
  door?: Layer["door"];
  /** Where the middle of the murti lies in its picture, if it is not the middle of that. */
  heart?: [x: number, y: number];
};

export type Walk = {
  /** What its places are called together. */
  called: string;
  /** What stands at a place: a temple with its murti in the sun, or a forest with a lila before the sun. */
  kind: "temple" | "grove";
  /** How large what a coin on the thread shows is in the opening painting, as a part of its width. */
  coin: number;
  /** How high the land rises below the first and the last words there, in hundredths of the scene. */
  high: number;
  /** What the first picture takes from them on a phone, at the right side and as a part of the window: a branch hangs there. */
  beside?: number;
  /** In walking order, by the name of the stop (content/editorial/pilgrimages/). */
  places: Record<string, Place>;
};

const WALKS: Record<keyof typeof GUESTS, Walk> = {
  ashtavinayak: {
    called: "The eight temples",
    kind: "temple",
    coin: 0.115,
    high: 30,
    places: {
      morgaon: { sky: ["#efb87c", "#fbe3b6"], orb: "#f39a45", ground: "marigold", land: ["dawn-hills", "dawn-ground", "dawn-field"], door: [0.5, 0.314, 0.119, 0.264], heart: [0.6, 0.5] },
      siddhatek: { sky: ["#a5ccb6", "#f1edca"], orb: "#fbe08f", ground: "marigold", land: ["hill-morning", "soil-morning", "road-green"], door: [0.503, 0.435, 0.121, 0.281] },
      pali: { sky: ["#8dc2c4", "#eff1d6"], orb: "#fdf0b8", ground: "marigold", land: ["day-hills", "soil-morning", "glade-noon"], low: 13, door: [0.5, 0.323, 0.109, 0.245] },
      mahad: { sky: ["#e9bf62", "#fdeebd"], orb: "#fbd06a", ground: "marigold", land: ["hill-gold", "soil-gold", "crop-gold"], door: [0.497, 0.333, 0.138, 0.312] },
      theur: { sky: ["#e4895c", "#f9c983"], orb: "#fcc566", ground: "clay", land: ["hill-dusk", "soil-dusk", "vraj-dusk"], door: [0.515, 0.285, 0.113, 0.229] },
      lenyadri: { sky: ["#0f1c3b", "#294573"], orb: "#f3e3b8", stars: 1, ground: "night", land: ["hill-night", "soil-night", "crop-night"], door: [0.5, 0.413, 0.097, 0.218] },
      ozar: { sky: ["#0b333d", "#295b5e"], orb: "#f6dfa6", stars: 0.6, ground: "teal", land: ["wood-moon", "soil-moon", "crop-moon"], door: [0.499, 0.339, 0.125, 0.296] },
      ranjangaon: { sky: ["#c295ab", "#f9d6bf"], orb: "#fbd3a4", ground: "clay", land: ["hill-first", "soil-first", "crop-first"], door: [0.5, 0.225, 0.111, 0.223] }
    }
  },
  "twelve-forests": {
    called: "The twelve forests",
    kind: "grove",
    coin: 0.088,
    high: 20,
    beside: 0.32,
    places: {
      madhuvana: { sky: ["#eebd63", "#f9dc98"], orb: "#ee7a34", ground: "marigold", land: ["wood-gold", "glade-gold", "river-gold"] },
      talavana: { sky: ["#e27a50", "#f9b973"], orb: "#d63a28", ground: "clay", land: ["wood-dusk", "glade-dusk", "river-dusk"] },
      kumudavana: { sky: ["#0b333d", "#295b5e"], orb: "#f6dfa6", stars: 0.6, ground: "teal", land: ["wood-moon", "glade-moon", "river-moon"] },
      kamyavana: { sky: ["#0f1c3b", "#294573"], orb: "#f3e3b8", stars: 1, ground: "night", land: ["wood-night", "glade-night", "river-night"] },
      bahulavana: { sky: ["#c295ab", "#f9d6bf"], orb: "#f0957a", ground: "clay", land: ["wood-first", "glade-first", "river-first"] },
      bhadravana: { sky: ["#efb87c", "#fbe6b8"], orb: "#f39a45", ground: "marigold", land: ["wood-morning", "vraj-grass", "road-river"] },
      khadiravana: { sky: ["#b4d1b0", "#f3f0cf"], orb: "#fbe08f", ground: "marigold", land: ["wood-morning", "vraj-grass", "road-river"] },
      mahavana: { sky: ["#a5ccbf", "#f2f1d2"], orb: "#fdeeb0", ground: "marigold", land: ["wood-morning", "vraj-grass", "road-river"] },
      lohavana: { sky: ["#8dc2c4", "#eff1d6"], orb: "#fdf0b8", ground: "marigold", land: ["wood-morning", "glade-noon", "road-river"] },
      bilvavana: { sky: ["#cdd69c", "#f7f1cb"], orb: "#fbdc80", ground: "marigold", land: ["wood-morning", "vraj-grass", "road-river"] },
      bhandiravana: { sky: ["#e9bf62", "#fdeebd"], orb: "#f6a832", ground: "marigold", land: ["wood-gold", "glade-gold", "river-gold"] },
      vrindavana: { sky: ["#d28a80", "#f8c596"], orb: "#e8663a", ground: "clay", land: ["wood-dusk", "glade-dusk", "river-dusk"] }
    }
  }
};

/** Where everything stands at a place, and what the sun does there: low when somebody comes, and then above the temple or behind the lila. */
const STANDS = {
  temple: {
    soil: -21, front: -37, sinks: { soil: 10, front: 11 },
    place: { depth: 0.92, w: 74, x: 0, b: 15 },
    sun: { low: [0, 34, 58], high: [0, 69, 60] }
  },
  grove: {
    soil: -12, front: -27, sinks: { soil: 4, front: 5 },
    place: { depth: 0.92, w: 106, x: 2, b: 14, tall: { w: 104, x: 0, b: 13 } },
    figure: { depth: 1, w: 62, x: 2, b: 9, tall: { x: 0 } },
    sun: { low: [0, 30, 50], high: [0, 52, 54] }
  }
} as const;

/** A cut layer of the walk. */
export type Cut = Layer & {
  /** How far it sinks while the deity rises: the eye looks up. */
  sinks?: number;
};

/** The first scene, a place, or the last page: everything that is drawn there. */
export type Scene = {
  sky: Place["sky"];
  stars: number;
  ground: Place["ground"];
  layers: Cut[];
  orb: string;
  /** Who stands in the sun. In the forests somebody stands before it instead. */
  figure?: { src: Art; middle: readonly [x: number, y: number]; wide: number };
  /** Whom one meets here, in the sun or on the ground. The page describes that picture to those who don't see it. */
  who?: Art;
};

const two = (number: number) => String(number).padStart(2, "0");

/** All scenes of a pilgrimage in walking order. The first and the last one are the scene of the panorama. */
export function scenesOf(slug: string): Scene[] {
  const { kind, places } = WALKS[slug as keyof typeof WALKS], { orb, layers, sky } = sceneAt(slug as keyof typeof WALKS), { src, middle, wide } = GUESTS[slug as keyof typeof WALKS];
  const gate: Scene = { sky: sky as Place["sky"], stars: 0, ground: kind === "temple" ? "marigold" : "clay", layers, orb, figure: { src, middle, wide } };
  const { soil, front, sinks, place, ...stand } = STANDS[kind];
  const band = (name: string, rest: Pick<Cut, "depth" | "w" | "b"> & Partial<Cut>): Cut => ({ src: `/art/land/${name}.webp`, strip: true, torn: true, x: 0, hold: 0.2, ...rest });
  return [
    gate,
    ...Object.values(places).map(({ sky: hour, orb: disc, stars = 0, ground, land, low = 0, door, heart = [0.5, 0.5] }, index): Scene => {
      const number = two(index + 1), figure: Art = `/art/${slug}/${kind === "temple" ? "murti" : "figure"}-${number}.webp`;
      return {
        sky: hour, stars, ground, orb: disc,
        layers: [
          band(land[0], { depth: 0.3, w: 222, b: 3 - low, far: true }),
          band(land[1], { depth: 0.92, w: 222, b: soil, sinks: sinks.soil }),
          { src: `/art/${slug}/${kind}-${number}.webp`, ...place, door, sinks: sinks.soil },
          ...("figure" in stand ? [{ src: figure, ...stand.figure, sinks: sinks.soil }] : []),
          band(land[2], { depth: 1.32, w: 236, b: front, sinks: sinks.front })
        ],
        figure: kind === "temple" ? { src: figure, middle: heart, wide: 0.8 } : undefined,
        who: figure
      };
    }),
    gate
  ];
}

export const walkOf = (slug: string): Walk => WALKS[slug as keyof typeof WALKS];

/** The colour the pictures of a pilgrimage were painted on before, for the small ones that lead to a stop. */
export const worldOf = (slug: string): { ground: Pigment } => ({ ground: slug === "ashtavinayak" ? "terracotta" : "madder" });

/* ---------------------------------------------------------------- the window */

/** Somebody holds a phone, or a tablet upright: the words stand above the picture and not beside it. In a stylesheet: (max-aspect-ratio: 9/10). */
export const TALL = "(max-aspect-ratio: 9/10)";

export type WalkView = View & {
  /** Wide, but nearly a square. The scene is drawn smaller, and the peacock's tree larger. */
  narrow: boolean;
  /** How much higher the land lies on a phone, where the thread of the stops covers the ground. */
  lift: number;
  /** On a tall page, the height in pixels that the words leave for the first and the last picture. */
  room?: [first: number, last: number];
};

export function walkView(width: number, height: number, tall: boolean): WalkView {
  const narrow = !tall && width / 165 < height / 100;
  return { width, height, tall, narrow, unit: tall ? Math.min(height * 0.0052, width / 100) : Math.min(height / 100, width / 165), centre: width * (tall ? 0.5 : 0.715), lift: tall ? 7 : 0 };
}

/** Where in the walk a scene stands. The first and the last page are the same picture, and stand differently. */
export type Part = "first" | "place" | "last";

type Change = Partial<Pick<Layer, "w" | "x" | "b" | "h">>;

/** The first scene opens exactly as it was pressed, and then makes room for the words. */
const OPENED: Record<string, { wide?: Change; narrow?: Change; tall?: Change; last?: Change; lastTall?: Change }> = {
  "dawn-hills": { lastTall: { b: 2 } },
  "dawn-ground": { lastTall: { b: -24 } },
  "dawn-tree": { wide: { w: 42, x: -37, b: 24.5 }, last: { w: 36, x: -31 }, tall: { w: 42, x: -35, b: 25 }, lastTall: { w: 29, x: -26, b: 17 } },
  "dawn-temple": { wide: { w: 92, x: 9, b: 17 }, tall: { w: 84, x: -5, b: 19 }, lastTall: { w: 58, x: -4, b: 12 } },
  "dawn-flag": { wide: { w: 27, x: -16, b: 26, h: 62 }, tall: { w: 25, x: -27, b: 27, h: 56 }, lastTall: { w: 18, x: -19, b: 17, h: 38 } },
  "dawn-field": { lastTall: { b: -36 } },
  "dusk-far": { wide: { b: -1 }, tall: { b: -1 } },
  "dusk-river": { wide: { b: -19 }, tall: { b: -19 } },
  "dusk-tree": { wide: { x: 66.3 } }
};

/** The sun of the first and the last page: the way from the middle of the scene, its height, and its diameter. */
const SUNS: Record<string, { wide: number[]; narrow: number[]; tall?: number[]; last?: number[]; lastNarrow?: number[]; lastTall?: number[] }> = {
  ashtavinayak: { wide: [28.5, 71, 39], narrow: [25, 72, 37], tall: [25, 71, 44], lastTall: [21, 42, 31] },
  "twelve-forests": { wide: [-30, 78, 37], narrow: [-29, 80, 33], last: [-22, 81, 33], lastNarrow: [-26, 83, 31] }
};

/** The last picture on a tall page is drawn as high as the words allow. */
function lowered(view: WalkView): WalkView {
  const by = (view.room![1] / view.unit - 19) / 46;
  return { ...view, room: undefined, unit: view.unit * by, lift: (12 + view.lift) / by - 12 };
}

/** How much of a wide window belongs to the words, with the space before them: a little more than walk.module.css gives them. */
export const WORDS = 0.46;

/** The great tree stands between the words and the temple. The less room there is, the smaller it is drawn, and the nearer to the temple. */
function clearOfWords({ w = 0, x = 0, ...layer }: Layer, { width, unit, centre }: WalkView): Layer {
  const temple = OPENED["dawn-temple"].wide!.x!, reach = temple - x + w / 2, by = Math.min(1, (temple - (WORDS * width - centre) / unit) / reach);
  return { ...layer, w: w * by, x: temple + (x - temple) * by };
}

const travelOf = ({ depth, strip }: Layer, { width }: View, left: number, wide: number) => Math.max(depth * width * 1.04, strip ? 0 : Math.max(left + wide, width - left) + 20);

/** On a tall page the peacock stands right below the words, and its tree still reaches the top. */
function perched(layer: Layer, view: WalkView, part: Part): Pose {
  const { width, height, room } = view, last = part === "last";
  const drop = Math.max(0, (0.54 * height - room![last ? 1 : 0]) / 0.47), wide = (1.02 * height + drop) / layer.shape!;
  const left = last ? width * 1.045 - wide * 0.7 : width - wide * 0.955;
  return { left, bottom: -drop, width: wide, travel: travelOf(layer, view, left, wide) };
}

/** Where a layer stands on the page of the walk, in pixels. Nothing comes back for a drawing that belongs to a window of another shape. */
export function placed(layer: Layer, view: WalkView, part: Part): Pose | undefined {
  if (layer.only && (layer.only === "tall") !== view.tall) return undefined;
  if (part === "place") return poseIn(lifted({ ...layer, ...(view.tall && layer.tall) }, view), view);
  if (layer.only === "tall" && view.room) return perched(layer, view, part);
  const seen = part === "last" && view.room ? lowered(view) : view;
  const { wide, narrow, tall, last, lastTall } = OPENED[/[\w-]+(?=\.webp$)/.exec(layer.src)![0]] ?? {};
  const stood = { ...layer, ...(seen.tall ? { ...layer.tall, ...tall } : wide), ...(part === "last" && (seen.tall ? lastTall : last)), ...(seen.narrow && narrow) };
  if (layer.only && seen.narrow) {
    // In a window that is nearly square the tree is drawn larger, to reach the top, and most of it further to the right, clear of the words.
    const { width, height, unit } = seen, { w = 0, x = 0, b = 0, shape = 1 } = stood, drawn = w * unit, larger = Math.max(drawn, (height + 4 - b * unit) / shape);
    const left = width - drawn + x * unit - 0.15 * (larger - drawn);
    return { left, bottom: b * unit, width: larger, travel: travelOf(layer, seen, left, larger) };
  }
  return poseIn(lifted(!seen.tall && layer.src.endsWith("dawn-tree.webp") ? clearOfWords(stood, seen) : stood, seen), seen);
}

/** What was changed for a tall window is in the layer now, so nobody changes it a second time. */
const lifted = (layer: Layer, { lift }: WalkView): Layer => ({ ...layer, tall: undefined, arch: undefined, b: (layer.b ?? 0) + (layer.edge ? 0 : lift) });

/** The peacock's tree is drawn twice. While the page grows from one shape into another, one drawing lies on the other, bird upon bird. */
export function overTwin(layer: Layer, twin: Layer, pose: Pose): Pose {
  const [x, y, tail] = twin.bird!, [eye, brow, own] = layer.bird!, width = (tail * pose.width) / own;
  return { ...pose, left: pose.left + x * pose.width - eye * width, bottom: pose.bottom + (1 - y) * twin.shape! * pose.width - (1 - brow) * layer.shape! * width, width };
}

export type Disc = { x: number; y: number; size: number };

/** The middle of a disc, from the left side of the window and from the ground. In a tall window everything stands closer together. */
const discIn = ([x, y, size]: readonly number[], view: WalkView): Disc => {
  const disc = orbIn([x, y, size], view);
  return { ...disc, y: disc.y + view.lift * view.unit };
};
const discBetween = (one: Disc, other: Disc, part: number): Disc => ({ x: between(one.x, other.x, part), y: between(one.y, other.y, part), size: between(one.size, other.size, part) });

/** The sun of a place, from low (0) to high (1). */
export function sunAt(slug: string, view: WalkView, risen: number) {
  const { low, high } = STANDS[WALKS[slug as keyof typeof WALKS].kind].sun;
  return discIn(low.map((value, axis) => between(value, high[axis], risen)), view);
}

/** The sun of the first and the last page. It starts where the panorama has it (0) and makes room for the words (1). */
export function sunOfGate(slug: string, view: WalkView, part: Part, open: number): Disc {
  const start = sceneAt(slug as keyof typeof WALKS).sun, { wide, narrow, tall, last: end, lastNarrow, lastTall } = SUNS[slug], last = part === "last";
  const tree = view.room && sceneAt(slug as keyof typeof WALKS).layers.find(({ only }) => only === "tall");
  if (tree) {
    const { left, width } = perched(tree, view, part), free = left + width * 0.345, high = view.room![last ? 1 : 0];
    if (last) return { x: free * 0.5, y: high * 0.68, size: Math.min(free * 0.9, high * 0.46) };
    // Between the head of the peacock and the trunk, above its back.
    const size = width * 0.235;
    return discBetween(discIn(start, view), { x: left + width * 0.62, y: high - size * 0.5, size }, open);
  }
  // On a tall page these two are measured from the ground up as they are, and not drawn together.
  const straight = ([x, y, size]: number[], seen: WalkView): Disc => ({ x: seen.centre + x * seen.unit, y: (y + seen.lift) * seen.unit, size: size * seen.unit });
  if (last && view.room) return straight(lastTall!, lowered(view));
  if (view.tall) return discBetween(discIn(start, view), straight(tall ?? wide, view), open);
  const goal = (last && ((view.narrow && lastNarrow) || end)) || (view.narrow ? narrow : wide);
  const disc = discBetween(discIn(start, view), discIn(goal, view), open);
  // The branch of the peacock is higher in its larger tree, and Krishna's sun with it.
  return view.narrow && slug === "twelve-forests" ? { ...disc, y: disc.y + Math.max(0, view.height - 111 * view.unit) * open } : disc;
}
