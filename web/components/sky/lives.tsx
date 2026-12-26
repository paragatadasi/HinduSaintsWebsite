import { labelOf } from "@/lib/design/names";
import { getArt, getNetwork, type Relation } from "@/lib/library";
import { plainText, sentences } from "@/lib/library/text";
import { arrange, chartOf, COMPACT, WIDE, type Shape } from "./arrange";
import { tiesOf } from "./network";
import { isShown, overview } from "./overview";
import { Walk, type Person } from "./walk";
import { WORLDS, type World } from "./worlds";

type Props = {
  title: string;
  world: World;
  /** Whoever stands in the middle first. Without anybody the sky opens with all lives at once. */
  start?: string;
  /** On a profile the opening above has already said who this is. */
  profile?: boolean;
};

const BABA = "sri-shirdi-sai-baba";
/** With fewer circles there is not much to choose from, and one life stands in the middle at once. */
const LEAST = 5;

/**
 * How the lives of the saints are connected: all of them at once, or one life in the middle, whoever belongs to it around
 * it, and beside them what connects two people. Every place that shows it uses this, with another world or another first
 * life.
 */
export async function Lives({ title, world, start, profile }: Props) {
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
  const shown = circles.filter(isShown);
  const first = start ?? (shown.length < LEAST ? BABA : undefined);
  const scene = { ties, chart, nameOf: (slug: string) => people.find((person) => person.slug === slug)!.label };
  const both = <Sky,>(reckon: (shape: Shape) => Sky) => ({ compact: reckon(COMPACT), wide: reckon(WIDE) });

  // The question is about two accounts, so it is only asked where both can be read.
  const isTold = first === BABA && ["sri-meher-baba", "bayajibai"].every((slug) => ties.get(BABA)!.get(slug)?.account);
  const opening = isTold ? "A young man bows before a procession in Shirdi. A woman carries bread into the woods. Where do their paths meet?" : people.find(({ slug }) => slug === first)?.about;

  return (
    <Walk
      title={title}
      world={{ ...WORLDS[world], picture: await getArt(WORLDS[world].picture) }}
      people={people}
      // Every thread runs from left to right, so all of them hang the same way.
      relations={relations.map(({ between: [one, other], ...relation }): Relation => ({ ...relation, between: chart[one][0] < chart[other][0] ? [one, other] : [other, one] }))}
      // On a profile only the circles they belong to.
      circles={profile ? circles.filter((circle) => circle.saints.includes(first!)) : first ? circles : shown}
      chart={chart}
      start={first}
      // Reckoned here once, because another browser may round differently, and everybody has to begin with the same sky.
      {...(first
        ? { places: both((shape) => arrange({ ...scene, middle: first }, shape)) }
        : { all: both((shape) => overview(shown, scene, shape)) })}
      opening={profile ? undefined : opening}
      profile={profile}
    />
  );
}
