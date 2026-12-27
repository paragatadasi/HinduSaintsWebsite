/** The small line above the title of a poster. */
import type { Reading } from "@/lib/library/records";

const KINDS: Record<Reading["kind"], string> = { Story: "Story", Film: "Watch", Journal: "Essay", Collection: "Collection" };

/**
 * For posters that stand together. Where all of them are of one kind, each says whom it is about, as it does by itself.
 * Among several kinds it says what it is. The stories on Home and on their own page are one kind, to read or to watch,
 * so they keep their names and don't come through here.
 */
export function labelled<Poster extends Pick<Reading, "kind" | "over">>(posters: Poster[]): Poster[] {
  const several = new Set(posters.map(({ kind }) => kind)).size > 1;
  return several ? posters.map((poster) => ({ ...poster, over: KINDS[poster.kind] })) : posters;
}
