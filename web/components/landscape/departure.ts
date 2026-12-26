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
  /** Every picture that was on the page, and the file the browser had chosen for it. The next page shows that until its own is there. */
  pictures?: Map<string, string>;
};

/** Which picture an image shows, in whatever size. */
export const nameOf = ({ currentSrc, src }: HTMLImageElement) => {
  const { pathname, searchParams } = new URL(currentSrc || src);
  return searchParams.get("url") ?? pathname;
};

/** Somebody who waits longer than this has forgotten the picture. */
const PATIENCE = 6000;
let last: { departure: Departure; at: number } | undefined;

export const depart = (departure: Departure) => {
  const pictures = new Map([...document.images].filter(({ complete, currentSrc }) => complete && currentSrc).map((image) => [nameOf(image), image.currentSrc]));
  last = { departure: { ...departure, pictures }, at: performance.now() };
};

export function arriveAt(slug: string) {
  const set = last;
  last = undefined;
  return set && set.departure.to === slug && performance.now() - set.at < PATIENCE ? set.departure : undefined;
}
