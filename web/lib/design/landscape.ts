/**
 * The craft behind the landscapes that move: the panorama on Home, the arches on Experiences and the two pilgrimages. One
 * number, the hour of a day or the place on a walk, decides about everything else: the colour of the sky, where the sun
 * stands, and how far each cut layer has passed. An arrival, a drag, a swipe and a button all go through the same time.
 *
 * The scenes are painted for this site and show no real place. components/landscape/ draws them.
 */

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));

/** From 0 to 1 while the value goes from `from` to `to`, slow at both ends. `from` may be the larger one. */
export function ease(from: number, to: number, value: number) {
  const part = clamp((value - from) / (to - from));
  return part * part * (3 - 2 * part);
}

export const between = (one: number, other: number, part: number) => one + (other - one) * part;

/** Where something is on its path. Every point says when, and then what: [hour, x, y, …]. The curve stays round between them. */
export function along(path: number[][], when: number): number[] {
  if (when <= path[0][0]) return path[0].slice(1);
  for (let index = 1; index < path.length; index += 1) {
    if (when > path[index][0]) continue;
    const from = path[index - 1], to = path[index], before = path[index - 2] ?? from, after = path[index + 1] ?? to;
    const t = (when - from[0]) / (to[0] - from[0]);
    // Catmull and Rom's curve. The sun turns at noon without a corner.
    return from.slice(1).map((_, axis) => {
      const [w, x, y, z] = [before, from, to, after].map((point) => point[axis + 1]);
      return 0.5 * (2 * x + (y - w) * t + (2 * w - 5 * x + 4 * y - z) * t * t + (3 * x - w - 3 * y + z) * t * t * t);
    });
  }
  return path.at(-1)!.slice(1);
}

/** Lightness, and two colours. Mixed in OKLab, gold becomes indigo through plum and never through grey. */
type Lab = [number, number, number];

function labOf(hex: string): Lab {
  const [r, g, b] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Colours over time: [hour, colour, colour, …]. */
export type Colours = Array<[when: number, ...inks: Lab[]]>;
export const paint = (table: Array<[when: number, ...inks: string[]]>): Colours => table.map(([when, ...inks]) => [when, ...inks.map(labOf)]);

/** The colour at an hour, ready for a stylesheet. `ink` counts from 0. */
export function mix(colours: Colours, when: number, ink = 0) {
  let index = 1;
  while (index < colours.length - 1 && when > colours[index][0]) index += 1;
  const from = colours[index - 1], to = colours[index], part = clamp((when - from[0]) / (to[0] - from[0]));
  const [light, one, other] = (from[ink + 1] as Lab).map((value, axis) => between(value, (to[ink + 1] as Lab)[axis], part));
  return `oklab(${light.toFixed(4)} ${one.toFixed(4)} ${other.toFixed(4)})`;
}

/** The same numbers every time, so a page that was built once looks the same on every device. */
export function seeded(seed = 51378) {
  let state = seed;
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/**
 * One cut layer of a landscape. The stage is 100 units high: `w` is its width, `x` the way from the middle of the scene to its
 * own middle (with `edge`, from the right side of the window to its right side), `b` the way from the ground to its foot.
 */
export type Layer = {
  src: `/art/${string}`;
  /** Its speed. 1 goes with the window, less is further away, more is closer to the eye. */
  depth: number;
  w?: number;
  x?: number;
  b?: number;
  /** The cloth of a flag, `h` high with its pole. It is drawn anew for every moment (components/landscape/flutter.ts). */
  flag?: true;
  h?: number;
  /** A band of land across the whole window. `hold` is its horizon and `brim` the edge of the water, up from its foot, as parts of its width. */
  strip?: true;
  hold?: number;
  brim?: number;
  /** Its ends are torn in the file itself, so nothing has to be cut while it moves. Of a tree that is the side beyond the window. */
  torn?: true;
  /** So far away that it fades while the land passes. */
  far?: true;
  /** Comes in over the right side. */
  edge?: true;
  /** How it moves by itself (land.module.css). */
  life?: "wheat" | "perch" | "swell" | "roll" | "leaves" | "float";
  /** What is different in a tall window, where the words stand above the picture, */
  tall?: Partial<Pick<Layer, "w" | "x" | "b" | "h">>;
  /** and in an arch on Experiences, where somebody stands in the sun. */
  arch?: Partial<Pick<Layer, "w" | "x" | "b" | "h" | "stand">>;
  /** Drawn twice, for wide windows and for tall ones, where it has to reach the top. */
  only?: "wide" | "tall";
  /** How high it is for its width. */
  shape?: number;
  /** An open door, with the dark behind it: its middle from the left and from the ground, its width and its height, as parts of the drawing. */
  door?: readonly [x: number, y: number, width: number, height: number];
  /** A tall drawing: its height and largest width as parts of the window, and how much of it lies beyond the top and the right side. */
  stand?: { high: number; wide?: number; top: number; over: number };
  /** The eye of the peacock, and the way from there to the tip of its tail, as parts of the drawing's width. */
  bird?: [x: number, y: number, tail: number];
};

/** Four hours of one day on one river, in the order the panorama and the arches show them. The names are those of the experiences. */
export const SCENES: Record<"ashtavinayak" | "lotus-pond" | "twelve-forests" | "constellation", Layer[]> = {
  ashtavinayak: [
    { src: "/art/land/dawn-hills.webp", strip: true, torn: true, depth: 0.3, w: 222, x: 0, b: 9, hold: 0.12, far: true, arch: { b: 4 } },
    // The temple, its tree and its flag have one depth with the ground they stand on, so nothing floats while the land passes.
    { src: "/art/land/dawn-ground.webp", strip: true, torn: true, depth: 0.92, w: 222, x: 0, b: -20, hold: 0.2, arch: { b: -25 } },
    { src: "/art/land/dawn-tree.webp", depth: 0.92, w: 47, x: -42, b: 24.5, tall: { w: 50, x: -31, b: 26 }, arch: { w: 34, x: -28, b: 13 } },
    { src: "/art/land/dawn-temple.webp", depth: 0.92, w: 100, x: 8, b: 17, tall: { w: 98, x: 5, b: 19 }, arch: { w: 70, x: 2, b: 11 } },
    { src: "/art/land/dawn-flag.webp", flag: true, depth: 0.92, w: 29, x: -17, b: 26, h: 66, tall: { w: 28, x: -20, b: 27, h: 62 }, arch: { w: 16.5, x: -28, b: 13, h: 38 } },
    { src: "/art/land/dawn-field.webp", strip: true, torn: true, depth: 1.32, w: 236, x: 0, b: -31, hold: 0.23, life: "wheat", arch: { b: -35 } }
  ],
  "lotus-pond": [
    // In a wide window the far shore lies low, so the words above it stand on open sky.
    { src: "/art/land/day-far.webp", strip: true, torn: true, depth: 0.4, w: 258, x: -9, b: 17, hold: 0.06, far: true, tall: { w: 240, x: -7, b: 35 } },
    { src: "/art/land/day-water.webp", strip: true, torn: true, depth: 0.86, w: 240, x: 0, b: -48.6, hold: 0.333, brim: 0.273, tall: { b: -30.4 } },
    { src: "/art/land/day-lotus.webp", torn: true, depth: 1.3, w: 72, x: 36, b: -9, edge: true, life: "float", tall: { w: 70, x: 17, b: -7 } }
  ],
  "twelve-forests": [
    { src: "/art/land/dusk-far.webp", strip: true, torn: true, depth: 0.3, w: 222, x: 0, b: 7, hold: 0.12, far: true },
    { src: "/art/land/dusk-river.webp", strip: true, torn: true, depth: 0.82, w: 228, x: 0, b: -13, hold: 0.15 },
    { src: "/art/land/dusk-tree.webp", torn: true, depth: 1.34, w: 196.3, x: 53.3, b: -1, edge: true, life: "perch", only: "wide", shape: 0.5333, bird: [0.431, 0.283, 0.479] },
    { src: "/art/land/dusk-tall.webp", torn: true, depth: 1.34, edge: true, life: "perch", only: "tall", stand: { high: 1.02, top: 0.012, over: 0.045 }, shape: 1.5, bird: [0.383, 0.517, 0.756], arch: { stand: { high: 1.12, top: 0, over: 0.045 } } }
  ],
  constellation: [
    { src: "/art/land/sea-far.webp", strip: true, torn: true, depth: 0.55, w: 230, x: 0, b: -15, hold: 0.2, life: "swell" },
    { src: "/art/land/sea-near.webp", strip: true, torn: true, depth: 1.18, w: 246, x: 0, b: -29, hold: 0.23, life: "roll" },
    { src: "/art/land/night-leaves.webp", torn: true, depth: 1.4, w: 104, x: 9, b: 34, edge: true, life: "leaves", only: "wide", shape: 0.6667 },
    { src: "/art/land/night-tall.webp", torn: true, depth: 1.4, edge: true, life: "leaves", only: "tall", stand: { high: 1.05, wide: 1.2, top: 0.016, over: 0.3 }, shape: 1.5 }
  ]
};

/** The hour each scene belongs to. The day closes on itself: after 4 comes 0. */
export const HOURS = Object.keys(SCENES) as Array<keyof typeof SCENES>;
export const ring = (hour: number) => ((hour % 4) + 4) % 4;
/** The shortest way round the day from one hour to another, from −2 to 2. */
export function near(to: number, from: number) {
  let way = to - from;
  while (way > 2) way -= 4;
  while (way < -2) way += 4;
  return way;
}

/** Hour, way from the middle of the scene, height above the ground, diameter. */
export const SUN = [[0, 17, 53, 45], [0.5, 14, 80, 33], [1, -5, 79, 25], [1.5, -18, 66, 30], [2, -35, 45, 36], [2.5, -16, 54, 40], [3, -4, 37, 48], [3.4, 2, -34, 48], [3.55, 10, -34, 40], [4, 17, 53, 45]];
export const MOON = [[3.05, -34, -24, 20], [3.38, -37, 66, 23], [3.7, -44, 134, 24]];
/** The sky above and the sky below. */
export const SKIES: Array<[number, string, string]> = [[0, "#f2c778", "#fbe6b6"], [0.5, "#d8d9ac", "#f8edcb"], [1, "#b7cfa9", "#eef0d2"], [1.5, "#d9cb98", "#f6cba0"], [2, "#f0c57f", "#f19160"], [2.45, "#a24a50", "#ef6a45"], [3, "#111d3c", "#22335c"], [3.36, "#0e1c37", "#26406a"], [3.66, "#5f5573", "#ec9f78"], [4, "#f2c778", "#fbe6b6"]];
/** The sun itself. */
export const ORBS: Array<[number, string]> = [[0, "#f5a040"], [0.5, "#fbcf7a"], [1, "#fbe7a8"], [1.5, "#f6b25a"], [2, "#ee6a2c"], [2.5, "#e2432a"], [3, "#d93b29"], [3.6, "#ec6a34"], [4, "#f5a040"]];
export const SKY_COLOURS = paint(SKIES);
export const ORB_COLOURS = paint(ORBS);

/** A scene of the panorama as it stands at its own hour. A pilgrimage begins in the same picture, and so does its arch. */
export function sceneAt(name: keyof typeof SCENES) {
  const hour = HOURS.indexOf(name);
  const [, ...sky] = SKIES.find(([when]) => when === hour)!;
  return { layers: SCENES[name], sky, orb: ORBS.find(([when]) => when === hour)![1], sun: along(SUN, hour) as [x: number, y: number, size: number] };
}

/** A tall drawing comes in over the right side and always runs on beyond the top. In pixels: left, bottom, width. */
export function tallPose({ stand, shape = 1 }: Pick<Layer, "stand" | "shape">, { width, height }: { width: number; height: number }): [left: number, bottom: number, width: number] {
  const { high, wide = 9, top, over } = stand!;
  const w = Math.min((height * high) / shape, width * wide);
  return [width - w * (1 - over), height - w * shape * (1 - top), w];
}

/** A window wider than twice its height needs its bands larger to reach across. How far each then sinks, so that its horizon stays. */
export const sink = ({ hold = 0 }: Pick<Layer, "hold">, width: number, unit: number) => hold * Math.max(0, width * 1.2 - unit * 240);

/** A window somebody looks through, in pixels. `unit` is a hundredth of the stage behind it, `centre` the middle of the scene. */
export type View = { width: number; height: number; unit: number; centre: number; tall: boolean; arch?: true };

/** The window of the panorama. On a phone the words stand above the land, so it is drawn to a lower stage. */
export function panoramaView(width: number, height: number): View {
  const tall = width < 720;
  return { width, height, tall, unit: (height * (tall ? 0.6 : 1)) / 100, centre: width * (tall ? 0.5 : 0.71) };
}

/** An arch on Experiences. */
export const archView = (width: number, height: number): View => ({ width, height, tall: true, arch: true, unit: height / 100, centre: width / 2 });

/** Where a layer stands at its own hour, and how far away it is an hour later. All in pixels, `brim` from the ground to the edge of its water. */
export type Pose = { left: number; bottom: number; width: number; height?: number; travel: number; brim?: number };

/** Nothing comes back for a drawing that belongs to a window of another shape. */
export function poseIn(layer: Layer, view: View): Pose | undefined {
  const { width, height, unit, centre, tall, arch } = view;
  if (layer.only && (layer.only === "tall") !== tall) return undefined;
  const { depth, strip, edge, life, stand, shape, hold, brim, w = 0, x = 0, b = 0, h } = { ...layer, ...(tall && layer.tall), ...(arch && layer.arch) };
  let left: number, bottom: number, wide: number;
  if (stand) [left, bottom, wide] = tallPose({ stand, shape }, { width, height });
  else {
    wide = strip ? Math.max(width * 1.2 + Math.abs(x) * 2 * unit, w * unit) : w * unit;
    bottom = b * unit - (strip ? sink({ hold }, width, unit) : 0);
    // The lotus is cut off at the right side of its drawing, so that side stays beyond the window.
    // On a tablet held upright the torn end of a band would come in at the right side.
    if (strip) left = Math.max((width - wide) / 2 + x * unit - (tall ? wide * 0.12 : 0), width - wide * 0.92);
    else if (life === "float") left = Math.max(centre + x * unit - wide / 2, width - wide * 0.95);
    else left = edge ? width - wide + x * unit : centre + x * unit - wide / 2;
  }
  // Whatever stands in the scene is out of the window an hour later. Bands of land lie over each other instead.
  const travel = Math.max(depth * width * 1.04, strip ? 0 : Math.max(left + wide, width - left) + 20);
  return { left, bottom, width: wide, height: h && h * unit, travel, brim: brim && bottom + wide * brim };
}

/** The middle of the sun or the moon in a window, from its left side and from the ground, and its diameter. */
export function orbIn([x, y, size]: number[], { unit, centre, tall, arch }: View) {
  const low = tall && !arch;
  return { x: centre + x * (low ? 0.76 : 1) * unit, y: y * (low ? 0.9 : 1) * unit, size: size * unit };
}

/** Whoever goes on a pilgrimage begins with somebody who stands in the sun. The other experiences are entered without. */
export const hasGuest = (slug: string): slug is keyof typeof GUESTS => slug in GUESTS;

/** Who stands in the sun of an arch, and where that sun is. `middle` is the heart of the figure as parts of its picture, `wide` its width as a part of the sun. */
export const GUESTS = {
  ashtavinayak: { src: "/art/ashtavinayak/figure-01.webp", middle: [0.628, 0.505], wide: 0.8, sun: [0, 69, 54] },
  "twelve-forests": { src: "/art/twelve-forests/figure-00.webp", middle: [0.5, 0.5], wide: 0.9, sun: [-10, 70, 52] }
} as const;
