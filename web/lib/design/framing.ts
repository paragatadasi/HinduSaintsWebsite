/**
 * Where a portrait is cut. The archive's portraits come in every size and distance. Framed around the face, their
 * eyes meet the visitor's at the same height on every cover. Nothing in a picture is altered: it is only cropped.
 *
 * The measurements are the museum app's (kiosk/content/build-pack.mts), so both cut a portrait alike.
 */
import type { Picture } from "@/lib/library/schema";

/** A window onto the picture, as fractions of its width and height. */
export type Window = { x: number; y: number; w: number; h: number };

export type Framing = {
  /** Width divided by height. */
  ratio: number;
  /** How many times the size of the face the window is wide. */
  reach: number;
  /** How far down the window the face sits: 0.36 is a little above the middle. */
  eyes: number;
  /** A window narrower than this many pixels of the picture would look soft at the size it is shown. */
  sharp: number;
};

export const FRAMINGS = {
  /** The upper part of a cover. */
  cover: { ratio: 4 / 5, reach: 3.4, eyes: 0.36, sharp: 490 },
  /** A round or square face. */
  face: { ratio: 1, reach: 2.1, eyes: 0.476, sharp: 0 },
  /** Head and shoulders in a circle, as large as a hand and still sharp. */
  circle: { ratio: 1, reach: 3, eyes: 0.44, sharp: 300 },
  /** Somebody in the middle of a text. It is smaller than a cover, so the face is a little closer. */
  text: { ratio: 4 / 5, reach: 3.1, eyes: 0.4, sharp: 420 },
  /** The opening of a profile: the person, with room around them. */
  opening: { ratio: 8 / 7, reach: 5, eyes: 0.4, sharp: 700 },
  /** Somebody to sit beside, on the water: round, and more of the person than the face. */
  beside: { ratio: 1, reach: 3, eyes: 0.42, sharp: 260 }
} as const satisfies Record<string, Framing>;

/** What has to be known of a picture to cut it. */
type Framed = Pick<Picture, "width" | "height" | "face" | "focus" | "within">;

export function framePicture({ width, height, face, focus, within = [0, 0, 1, 1] }: Framed, { ratio, reach, eyes, sharp }: Framing): Window {
  const [from, above, across, down] = [within[0] * width, within[1] * height, within[2] * width, within[3] * height];
  const largest = Math.min(across, down * ratio);
  const size = face ? Math.max(face[2] * width, face[3] * height) : 0;
  const wide = face ? Math.min(largest, Math.max(size * reach, sharp)) : largest;
  const high = wide / ratio;
  const x = (face?.[0] ?? (focus?.x ?? 50) / 100) * width;
  const y = (face?.[1] ?? (focus?.y ?? 30) / 100) * height;
  const left = Math.min(Math.max(x - wide / 2, from), from + across - wide);
  const top = Math.min(Math.max(y - high * eyes, above), above + down - high);
  return { x: left / width, y: top / height, w: wide / width, h: high / height };
}

/**
 * How far a portrait moves up on its cover, as a fraction of the cover's width. Very close portraits do, so the name
 * never lies on a mouth.
 */
export function liftOf(picture: Framed) {
  if (!picture.face) return 0;
  const { w, y, h } = framePicture(picture, FRAMINGS.cover);
  const tall = 1 / FRAMINGS.cover.ratio;
  const size = Math.max(picture.face[2], (picture.face[3] * picture.height) / picture.width) / w;
  const middle = ((picture.face[1] - y) / h) * tall;
  const chin = middle + 0.62 * size;
  const highest = Math.max(0, middle - 0.1 * size - 0.24);
  return round(Math.min(Math.max(Math.min(chin - 0.67, highest), 0), 0.24));
}

/**
 * How far down its crop a face ends: 1 is the lower edge. A close portrait reaches to there, and so does one that was
 * taken with much room above the head.
 */
export function endOfFace(picture: Framed, framing: Framing) {
  if (!picture.face) return 0;
  const { y, h } = framePicture(picture, framing);
  return round((picture.face[1] + picture.face[3] / 2 - y) / h);
}

/** Whether a picture was made as a poster: two wide and three high, on a ground of its own, with a calm place for the title. */
export const fillsPoster = ({ width, height }: Pick<Picture, "width" | "height">) => Math.abs(width / height - 2 / 3) < 0.02;

/** Whether a portrait has enough pixels for a cover or an opening. One that has not is still good as a small round face. */
export const fillsCover = (picture: Framed) => framePicture(picture, FRAMINGS.cover).w * picture.width >= 120;

export const round = (value: number, digits = 4) => Number(value.toFixed(digits));
