/** How somebody goes on through the pages of a post (slides.tsx), as far as it can be said without a browser. */

/** Where a key leads from this page, if it leads anywhere. */
export function pageFor(key: string, at: number, count: number) {
  const to = new Map([["ArrowRight", at + 1], ["ArrowLeft", at - 1], ["Home", 0], ["End", count - 1]]).get(key);
  return to === undefined ? undefined : Math.max(0, Math.min(to, count - 1));
}

/**
 * Whether a page is there in full size. The one that is read comes first, and its neighbours once it has `come`. Whatever has
 * come already stays as long as it is near. So a slow connection never loads more than somebody is about to read.
 */
export function isLarge(index: number, at: number, come: ReadonlySet<number>) {
  const away = Math.abs(index - at);
  return away === 0 || (away === 1 && come.has(at)) || (away <= 2 && come.has(index));
}

/** How far a row is scrolled so that one of its pages is in sight. It moves only as far as it must. `edge` is the air at both its ends. */
export const inSight = (scrolled: number, room: number, edge: number, page: { left: number; width: number }) =>
  Math.max(page.left + page.width + edge - room, Math.min(scrolled, page.left - edge));
