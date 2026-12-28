/** What Chrome knows about the way to a phone. Safari and Firefox say nothing, and count as fast. */
type Connection = { saveData?: boolean; effectiveType?: string };

/**
 * Whether every megabyte counts: somebody told their phone to save data, or its network is slow just now. Then a page loads
 * what is on it, and nothing for later. Ask when something is about to be loaded, because a train goes on.
 */
export function savesData() {
  const connection = typeof navigator === "undefined" ? undefined : (navigator as { connection?: Connection }).connection;
  return Boolean(connection?.saveData || (connection?.effectiveType ?? "4g") !== "4g");
}

/** Painted land is soft by nature, and two thirds of its dots are nearly as good as all of them. They weigh less than half. */
const ENOUGH = 0.65;

/** For a picture that nobody has asked for yet, and that is shown this wide. Where every megabyte counts, it asks for a smaller file. */
export function spare(picture: HTMLImageElement, width: number) {
  if (savesData()) picture.sizes = `${Math.round(width * ENOUGH)}px`;
}

/** The same for `sizes` in vw, before there is a picture. Only for what the browser paints: the server cannot know the network. */
export const spared = (sizes: string) => sizes.replace(/[\d.]+(?=vw)/g, (width) => String(Math.round(Number(width) * ENOUGH)));
