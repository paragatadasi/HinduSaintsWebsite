/**
 * Who can be sat with: whoever has a real photograph in high quality, and words of their own whose source anybody can open.
 * An editor looks at the photograph and names it in the note of the saint (`photograph`), everything else is decided here. The
 * profile, a story, an essay, the doors, the pond and the page itself ask for this one answer, so no two of them can differ.
 */
import type { Picture, Source, Words } from "./schema";

/** What waits for whoever sits down with a saint. */
export type Sitting = { photograph: Picture; words: Array<Words & { source: Source }> };

/** The shorter side of a photograph, in pixels. It fills half of a laptop, and a smaller one is no longer a face there. */
export const LEAST = 600;

export const isLarge = ({ width, height }: Pick<Picture, "width" | "height">) => Math.min(width, height) >= LEAST;

/** The words as a page gets them: a post of our own is no longer among their sources (lib/sources.ts). */
export function sittingOf(photograph: Picture | undefined, said: Words[] = []): Sitting | undefined {
  const words = said.filter((one): one is Sitting["words"][number] => Boolean(one.source?.href));
  return photograph && isLarge(photograph) && words.length ? { photograph, words } : undefined;
}
