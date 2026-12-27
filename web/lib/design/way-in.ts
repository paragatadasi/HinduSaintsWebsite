/**
 * The ways into the Constellation and the Lotus Pond: the picture somebody pressed grows until it is the page. Everything in it
 * has one path from its first moment to its last, so nothing stops on the way. This file only reckons where something is, in
 * milliseconds since the first movement. components/landscape/way-in.ts draws it.
 */
import { between, clamp } from "./landscape";

/** Where something lies, in pixels. */
export type Box = Pick<DOMRect, "x" | "y" | "width" | "height">;
export type Spot = { x: number; y: number };

/** How much of a time is over, from 0 to 1. */
export const part = (time: number, from: number, to: number) => clamp((time - from) / (to - from));

/** A curve of CSS for what is worked out here, moment by moment. */
const curve = (x1: number, y1: number, x2: number, y2: number) => (time: number) => {
  const along = (one: number, other: number, t: number) => 3 * one * t * (1 - t) ** 2 + 3 * other * t * t * (1 - t) + t ** 3;
  let [low, high] = [0, 1];
  for (let turn = 0; turn < 24; turn += 1) {
    const t = (low + high) / 2;
    if (along(x1, x2, t) < clamp(time)) low = t;
    else high = t;
  }
  return along(y1, y2, (low + high) / 2);
};

/** How the picture grows, softly at both ends. */
export const soft = curve(0.42, 0.06, 0.3, 1);
/** How a camera draws nearer: soon under way, and then slower and slower to the very end. */
export const glide = curve(0.3, 0, 0.15, 1);
/** Without a jolt at either end: neither the speed jumps, nor how it changes. */
export const calm = (time: number) => time ** 3 * (time * (6 * time - 15) + 10);

/** Something on its way from one place to another. */
export const midway = (from: Box, to: Box, time: number): Box => ({
  x: between(from.x, to.x, time),
  y: between(from.y, to.y, time),
  width: between(from.width, to.width, time),
  height: between(from.height, to.height, time)
});

/** Where a picture twice as wide as high lies when it covers a box from the top: the engraved night. */
export function nightOver({ x, y, width, height }: Box): Box {
  const wide = Math.max(width, 2 * height);
  return { x: x + (width - wide) / 2, y, width: wide, height: wide / 2 };
}

/* ---------------------------------------------------------------- rings of light */

type Wave = { from: number; to: number; begins: number; lasts: number };

/** A ring that goes out from the edge of the sun. It slows a little on its way, as a ripple does. */
export const waveOf = ({ from, to, begins, lasts }: Wave) => ({
  /** How far it has come. */
  reach: (time: number) => between(from, to, 1 - (1 - part(time, begins, begins + lasts)) ** 1.45),
  /** When it passes somebody who is that far away. */
  passes: (distance: number) => begins + lasts * (1 - (1 - part(distance, from, to)) ** (1 / 1.45))
});

/** How wide a portrait is while it opens, from a point of light to its frame. */
export const opened = (time: number) => between(0.06, 1, 1 - (1 - time) ** 3.2);

/** The light of the rings, and of a star that travels. */
export const LIGHT = { ring: "#f3dcab", star: "#fff3cf" };

/** Every star of the print goes to the nearest face that no other star goes to. Nobody has more than one, and the others are lit where they stand. */
export function starsFor(faces: Spot[], stars: Spot[]) {
  const guides = new Map<Spot, Spot>();
  for (const star of stars) {
    const free = faces.filter((face) => !guides.has(face)), far = ({ x, y }: Spot) => Math.hypot(x - star.x, y - star.y);
    if (free.length) guides.set(free.reduce((best, face) => (far(face) < far(best) ? face : best)), star);
  }
  return guides;
}
