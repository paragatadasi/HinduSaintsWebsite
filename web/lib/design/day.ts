/**
 * One day on one river, for the panorama on Home: what is there at every hour, from dawn (0) over day (1) and dusk (2) to
 * night (3) and back to dawn (4). Nothing is painted while the land passes. Every sky, every sun and the light on the water
 * wait where they are, and the hour only moves, covers and uncovers them. So the smallest phone keeps up with a finger.
 */
import type { Ground, PosterGround } from "@/lib/library/schema";
import { along, clamp, ease, HOURS, mix, MOON, near, ORBS, poseIn, ring, SCENES, SKIES, SKY_COLOURS, SUN, type Layer, type View } from "./landscape";

/** The ground of a scene: the field, the pond, the river, the waves. */
const isGround = ({ strip, far, depth }: Layer) => Boolean(strip && !far && depth > 0.8 && depth < 1.2);

/** Everything cut that stands in the four hours, the closest to the eye last. `firm` is the ground of an hour, and whatever stands on it. */
export const LAYERS = HOURS.flatMap((name, hour) => SCENES[name].map((layer, _, scene) => ({ ...layer, hour, firm: scene.some((other) => isGround(other) && other.depth === layer.depth) })))
  .toSorted((one, other) => one.depth - other.depth);
/** The light on the water lies before the water and behind the waves. */
export const BEFORE_LIGHT = LAYERS.filter(({ depth }) => depth < 1.05).length;

/** Halfway between two skies stands one more that was mixed without grey. A browser does the rest, and nobody sees a difference. */
const SKY_HOURS = SKIES.flatMap(([hour], index) => (index ? [(SKIES[index - 1][0] + hour) / 2, hour] : [hour]));
export const SKY = SKY_HOURS.map((hour) => ({ above: mix(SKY_COLOURS, hour), below: mix(SKY_COLOURS, hour, 1) }));

/** The sun is printed in eight colours, and at every hour two of them meet. */
export const SUNS = ORBS.slice(0, -1).map(([, ink]) => ink);
/** The largest it gets. It is painted once in this size, in hundredths of the stage. */
export const LARGEST = Math.max(...SUN.map(([, , , size]) => size));

/** What the sky looks like at an hour. All parts are between 0, not there, and 1. */
export function lightAt(when: number) {
  const hour = ring(when), sky = clamp(SKY_HOURS.findLastIndex((start) => start <= hour), 0, SKY_HOURS.length - 2);
  const night = ease(2.45, 2.95, hour) * ease(3.76, 3.42, hour);
  const now = clamp(ORBS.findLastIndex(([start]) => start <= hour), 0, SUNS.length - 1), part = (hour - ORBS[now][0]) / (ORBS[now + 1][0] - ORBS[now][0]);
  // Below the horizon the sun goes out, and on its other side it is lit again.
  const up = ease(3.46, 3.3, hour) + ease(3.5, 3.6, hour);
  return {
    /** This sky is whole, and so much of the next one lies over it. */
    sky, over: (hour - SKY_HOURS[sky]) / (SKY_HOURS[sky + 1] - SKY_HOURS[sky]),
    sun: along(SUN, hour), moon: along(MOON, hour),
    /** One of the two that meet is always whole. */
    suns: SUNS.map((_, index) => up * (index === now ? ease(1, 0.5, part) : index === (now + 1) % SUNS.length ? ease(0, 0.5, part) : 0)),
    // Before that it is below the horizon. On a phone the sky is taller than its way, so daylight has to put it out.
    moonlight: hour < MOON[0][0] ? 0 : ease(3.7, 3.5, hour),
    night,
    /** The engraved night of the Constellation, once the sky is as dark as that. It lies behind the stars. */
    dark: ease(2.5, 2.98, hour) * ease(3.42, 3.02, hour),
    cuts: 0.62 - 0.5 * night,
    birds: clamp(1 - night * 1.4),
    /** The way of the light on the water belongs to the sun by day, and to the red sun at night. */
    shine: { day: 0.8 * ease(0.62, 0.95, hour) * ease(1.4, 1.05, hour), night: ease(2.5, 2.9, hour) * ease(3.34, 3.1, hour) },
    /** How far the thread between the stars is drawn. */
    thread: ease(0.62, 0.06, Math.abs(near(3, hour))),
    /** Where the short cuts in the sky are, in hours. They come back at night, when hardly anybody sees them. */
    drift: 4 * ease(2.5, 3.6, hour) - hour
  };
}

/**
 * Where all of them stand in a window. The ground goes exactly as far as the finger, one window an hour, so it leaves no gap
 * before the next land. What stands on it goes along, and nothing floats.
 */
export const placeIn = (view: View) => LAYERS.map((layer) => {
  const pose = poseIn(layer, view);
  return pose && layer.firm ? { ...pose, travel: view.width } : pose;
});

/** All but not there: a layer that waits beside the window is painted before somebody needs it. */
const READY = 0.002;

/** How much of a layer is there while its own hour is this far away. Whatever is far away fades, and the next ground comes in from the side. */
export function presence({ far, firm, strip }: Pick<(typeof LAYERS)[number], "far" | "firm" | "strip">, away: number) {
  const way = Math.abs(away);
  if (way >= 1.12) return 0;
  return Math.max(READY, far ? ease(0.64, 0.2, way) : firm ? ease(1, 0.94, way) : strip ? ease(0.98, 0.78, way) : 1);
}

/** The words of an hour wait until the land has almost settled behind them. */
export const wordsAt = (away: number) => ease(0.2, 0.03, Math.abs(away));

/** Whose inks can be read on the sky. The words lie on the painted sky itself, so a test measures it. */
export const groundAt = (hour: number): Ground | PosterGround => (ring(hour) > 2.3 && ring(hour) < 3.8 ? "night" : Math.round(ring(hour)) === 1 ? "celadon" : "marigold");

/* ---------------------------------------------------------------- the ways through the day */

/** From where somebody is to the next stop of the day, always forwards or always back. Whoever is all but there is there. */
const NEARLY = 0.04;
const onwards = (from: number, to: number, way: 1 | -1) => way * (ring(way * (to - from) + NEARLY) - NEARLY);

/** Hours. Whoever pulls the land further than this goes on, and somebody quicker than this many hours a second does too. */
const ENOUGH = 0.16;
const FLICK = 0.7;

/**
 * Where a day comes to rest that was let go at `hour`, after it was pulled by `moved` hours, at `speed` hours a second:
 * which of the stops it is, and the way there. Pulling back at the end takes it back.
 */
export function restOf(stops: readonly number[], hour: number, moved: number, speed: number) {
  const way = Math.sign(Math.abs(speed) > FLICK ? speed : Math.abs(moved) > ENOUGH ? moved : 0);
  const ways = stops.map((stop) => (way ? onwards(hour, stop, way as 1 | -1) : near(stop, ring(hour))));
  const stop = ways.reduce((best, by, index) => (Math.abs(by) < Math.abs(ways[best]) ? index : best), 0);
  return { stop, by: ways[stop] };
}

/** The way to a stop somebody asked for by its name, or as the next one or the one before. */
export const wayTo = (stop: number, hour: number, way?: 1 | -1) => (way ? onwards(ring(hour), stop, way) : near(stop, ring(hour)));

/**
 * How much of a way is done after a part of its time. It begins with the speed the land has, in ways of its own per that
 * time, and always ends slowly: so a button, a throw and a change of mind are one movement.
 */
export const travelled = (by: number, speed: number, part: number) => by * part * part * (3 - 2 * part) + speed * part * (1 - part) ** 2;

/** No faster than this, or the land would run past its goal and come back. */
export const held = (by: number, speed: number) => clamp(speed, -3 * Math.abs(by), 3 * Math.abs(by));

/** Milliseconds. A long way takes longer, but nobody waits for it. */
export const lasting = (by: number) => Math.min(2900, 1050 + 850 * Math.abs(by));
/** The same after a hand let go, which already did a part of the way. */
export const settling = (by: number) => 480 + 420 * Math.min(1, Math.abs(by));
