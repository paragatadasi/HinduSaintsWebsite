/** The small line above the title of a poster. */
import type { Collection, Reading } from "@/lib/library/records";

const KINDS: Record<Reading["kind"], string> = { Story: "Story", Film: "Watch", Journal: "Essay", Collection: "Collection" };

/**
 * For posters that stand together. Where all of them are of one kind, each says whom it is about, as it does by itself.
 * Among several kinds it says what it is. The stories on Home and on their own page are one kind, to read or to watch,
 * so they keep their names and don't come through here. In a collection that goes step by step it names its step before that.
 */
export function labelled<Poster extends Pick<Reading, "kind" | "over"> & { step?: string }>(posters: Poster[]): Poster[] {
  const several = new Set(posters.map(({ kind }) => kind)).size > 1 || posters.some(({ step }) => step);
  return several ? posters.map((poster) => ({ ...poster, over: [poster.step, KINDS[poster.kind]].filter(Boolean).join(" • ") })) : posters;
}

/** What a row of them is called, whichever kinds there are: "Stories", "Collections & essays", "Collections, stories & essays". */
export function kindsOf(posters: Array<Pick<Reading, "kind">>) {
  const has = (...kinds: Array<Reading["kind"]>) => posters.some(({ kind }) => kinds.includes(kind));
  const names = [has("Collection") && "collections", has("Story", "Film") && "stories", has("Journal") && "essays"].filter((name) => name !== false);
  const text = [names.slice(0, -1).join(", "), ...names.slice(-1)].filter(Boolean).join(" & ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** All that a collection holds, in the order it is meant to be read: what belongs to no step, then step by step. */
export function inOrder<Told extends { slug: string }>({ essays, stories, steps }: { essays: Told[]; stories: Told[]; steps: Collection["steps"] }): Array<Told & { step?: string }> {
  const all = [...essays, ...stories];
  const stepped = steps.flatMap(({ name, of }) => of.flatMap((slug) => all.filter((told) => told.slug === slug)).map((told) => ({ ...told, step: name })));
  return [...all.filter(({ slug }) => !stepped.some((told) => told.slug === slug)), ...stepped];
}
