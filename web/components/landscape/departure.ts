/**
 * Whoever presses a landscape walks into it: the page of the experience grows out of the picture that was pressed. The picture
 * says where it stood just before the page changes, and the new page asks once when it arrives. Nothing of it is kept.
 */
export type Departure = {
  /** The slug of the experience somebody sets out to. */
  to: string;
  /** The window of the panorama on Home, or an arch on Experiences. They show the first scene in two ways. */
  from: "panorama" | "arch";
  /** Where the picture stood in the window of the browser. */
  box: DOMRect;
  /** On Home its words become the words of the page: the small line, the title, and the size of its letters in pixels. */
  words?: { over: DOMRect; title: DOMRect; size: number };
  /** Every picture that was on the page, and the file the browser had chosen for it. The next page shows that until its own is there. */
  pictures?: Map<string, string>;
  /** The picture itself, for a page that takes it apart (way-in.ts). */
  print?: Print;
};

/** A picture as it stood in one moment, and where each of its parts was. A part knows its place on that list: data-part. */
export type Print = { copy: HTMLElement; boxes: DOMRect[] };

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

/** The parts of a painted scene somebody may want to find again: its layers, the sun, the light on the water and the stars that belong together. */
const PARTS = "[data-land], [data-orb], [data-shine], [data-star]";

/** Takes a picture along as it looks in this moment. Whatever moved by itself stands still in the copy, and what nobody saw stays behind. */
export function printOf(picture: HTMLElement): Print {
  const copy = picture.cloneNode(true) as HTMLElement;
  const [own, copies] = [picture, copy].map((one) => [one, ...one.querySelectorAll<HTMLElement>("*")]);
  const twin = new Map<Element, HTMLElement>(own.map((element, index) => [element, copies[index]]));
  for (const { effect } of picture.getAnimations({ subtree: true })) {
    const { target, pseudoElement } = effect as KeyframeEffect;
    if (!target || pseudoElement) continue;
    const { opacity, transform, translate } = getComputedStyle(target);
    Object.assign(twin.get(target)!.style, { animation: "none", transition: "none", opacity, transform, translate });
  }
  // The land of the next hour already waits beside the window, all but not there.
  const isSeen = (element: Element) => !element.closest("[data-out]") && element.getClientRects().length > 0 && Number(getComputedStyle(element).opacity) > 0.01;
  const boxes: DOMRect[] = [];
  for (const element of own.filter((part) => part.matches(PARTS))) {
    if (isSeen(element)) twin.get(element)!.setAttribute("data-part", String(boxes.push(element.getBoundingClientRect()) - 1));
    else twin.get(element)!.remove();
  }
  for (const element of copies) {
    element.removeAttribute("id");
    if (element.hasAttribute("data-out")) element.remove();
    if (element instanceof HTMLImageElement) element.decoding = "sync";
  }
  return { copy, boxes };
}
