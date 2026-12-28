/** Who is connected with whom, and how somebody walks from one life to another. */
import type { Circle, Relation } from "@/lib/library/records";

/** For each person everybody they are connected with, and what connects the two. */
export type Ties = Map<string, Map<string, Relation>>;

export function tiesOf(relations: Relation[]): Ties {
  const ties: Ties = new Map();
  const tie = (one: string, other: string, relation: Relation) => ties.set(one, (ties.get(one) ?? new Map()).set(other, relation));
  // Relations somebody wrote about come first, so of two equally long ways the one that can be told is taken.
  for (const relation of relations.toSorted((one, other) => Number(!one.account) - Number(!other.account))) {
    const [one, other] = relation.between;
    tie(one, other, relation);
    tie(other, one, relation);
  }
  return ties;
}

/** How many relations lie between somebody and everybody who can be reached. The nearest come first. */
export function stepsFrom(ties: Ties, start: string): Map<string, number> {
  const steps = new Map([[start, 0]]);
  for (const [slug, step] of steps) for (const next of ties.get(slug)?.keys() ?? []) if (!steps.has(next)) steps.set(next, step + 1);
  return steps;
}

/**
 * The shortest way from one life to another, both included. Undefined where no relation leads there. Of several it is
 * the same one from either end, so a face and the words beside the sky never tell two different ways.
 */
export function wayBetween(ties: Ties, from: string, to: string): string[] | undefined {
  if (from > to) return wayBetween(ties, to, from)?.toReversed();
  const steps = stepsFrom(ties, to);
  if (!steps.has(from)) return undefined;
  const way = [from];
  while (way.at(-1) !== to) way.push([...ties.get(way.at(-1)!)!.keys()].find((next) => steps.get(next) === steps.get(way.at(-1)!)! - 1)!);
  return way;
}

/** Everybody around one life: meetings first, bare connections last, and within a kind whoever leads on to most others. */
export function around(ties: Ties, slug: string, kinds: string[]): Array<[slug: string, relation: Relation]> {
  const ways = (other: string) => ties.get(other)!.size;
  return [...ties.get(slug)!].toSorted(([one, { kind }], [other, { kind: otherKind }]) => kinds.indexOf(kind) - kinds.indexOf(otherKind) || ways(other) - ways(one));
}

/** Who leads on from one life: whoever is connected with most others first, and in a circle those who belong to it. The way somebody came is not among them. */
export function onward(ties: Ties, slug: string, before?: string, circle: string[] = []): string[] {
  const worth = (other: string) => ties.get(other)!.size + (circle.includes(other) ? ties.size : 0);
  return [...ties.get(slug)!.keys()].filter((other) => other !== before).toSorted((one, other) => worth(other) - worth(one));
}

/** Only the relations between these people. */
export const among = (relations: Relation[], people: string[]) => relations.filter(({ between }) => between.every((slug) => people.includes(slug)));

/** The saint who stands for a circle is in its middle first. Without one, it is whoever has the most relations inside of it. */
export function heartOf({ heart: chosen, saints }: Circle, relations: Relation[]): string {
  if (chosen) return chosen;
  const ties = tiesOf(among(relations, saints));
  const count = (slug: string) => ties.get(slug)?.size ?? 0;
  return saints.reduce((heart, slug) => (count(slug) > count(heart) ? slug : heart));
}
