/**
 * Whoever presses a landscape walks into it: the page of the pilgrimage grows out of the picture that was pressed. The picture
 * says where it stood just before the page changes, and the new page asks once when it arrives. Nothing of it is kept.
 */
export type Departure = {
  /** The slug of the pilgrimage somebody sets out to. */
  to: string;
  /** The window of the panorama on Home, or an arch on Experiences. They show the first scene in two ways. */
  from: "panorama" | "arch";
  /** Where the picture stood in the window of the browser. */
  box: DOMRect;
  /** On Home its words become the words of the page: the small line, the title, and the size of its letters in pixels. */
  words?: { over: DOMRect; title: DOMRect; size: number };
};

/** Somebody who waits longer than this has forgotten the picture. */
const PATIENCE = 6000;
let last: { departure: Departure; at: number } | undefined;

export const depart = (departure: Departure) => {
  last = { departure, at: performance.now() };
};

export function arriveAt(slug: string) {
  const set = last;
  last = undefined;
  return set && set.departure.to === slug && performance.now() - set.at < PATIENCE ? set.departure : undefined;
}
