import { getArt, getNetwork, type Relation } from "@/lib/library";
import { plainText, sentences } from "@/lib/library/text";
import { arrange, chartOf, COMPACT, WIDE } from "./arrange";
import { tiesOf } from "./network";
import { Walk, type Person } from "./walk";
import { labelOf } from "./words";
import { WORLDS, type World } from "./worlds";

type Props = {
  title: string;
  world: World;
  /** Whoever stands in the middle first. */
  start?: string;
  /** On a profile the opening above has already said who this is. */
  profile?: boolean;
};

const BABA = "sri-shirdi-sai-baba";

/**
 * How the lives of the saints are connected: one life in the middle, whoever belongs to it around it, and beside them
 * what connects two people. Every place that shows it uses this, with another world or another first life.
 */
export async function Lives({ title, world, start = BABA, profile }: Props) {
  const { saints, relations, circles } = await getNetwork();
  const ties = tiesOf(relations);
  const chart = chartOf(ties);
  const people = saints.map(({ slug, name, shortName, alsoKnownAs, href, ground, portrait, dates, over, summary }): Person => ({
    slug,
    label: labelOf(shortName),
    names: [name, ...alsoKnownAs],
    href,
    ground,
    portrait,
    over: dates ?? over,
    about: summary && sentences(plainText(summary), 220)
  }));
  const first = ties.has(start) ? start : saints[0].slug;
  const scene = { middle: first, ties, chart, nameOf: (slug: string) => people.find((person) => person.slug === slug)!.label };

  // The question is about two accounts, so it is only asked where both can be read.
  const isTold = first === BABA && ["sri-meher-baba", "bayajibai"].every((slug) => ties.get(BABA)!.get(slug)?.account);
  const opening = isTold ? "A young man bows before a procession in Shirdi. A woman carries bread into the woods. Where do their paths meet?" : people.find(({ slug }) => slug === first)!.about;

  return (
    <Walk
      title={title}
      world={{ ...WORLDS[world], picture: await getArt(WORLDS[world].picture) }}
      people={people}
      // Every thread runs from left to right, so all of them hang the same way.
      relations={relations.map(({ between: [one, other], ...relation }): Relation => ({ ...relation, between: chart[one][0] < chart[other][0] ? [one, other] : [other, one] }))}
      circles={circles}
      chart={chart}
      start={first}
      // Reckoned here once, because another browser may round differently, and everybody has to begin with the same sky.
      places={{ compact: arrange(scene, COMPACT), wide: arrange(scene, WIDE) }}
      opening={profile ? undefined : opening}
      profile={profile}
    />
  );
}
