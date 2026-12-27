import { labelOf } from "@/lib/design/names";
import { getArt, getNetwork, type Relation } from "@/lib/library";
import { plainText, sentences } from "@/lib/library/text";
import { arrange, chartOf, COMPACT, WIDE, type Shape } from "./arrange";
import { tiesOf } from "./network";
import { isShown, overview } from "./overview";
import { Walk, type Person } from "./walk";

type Props =
  /** The full constellation, below a line with its title. */
  | { title: string; of?: undefined }
  /** A saint's own part of it, on their page: they stand in the middle, and only their circles can be chosen. */
  | { title?: undefined; of: string };

const BABA = "sri-shirdi-sai-baba";
/** With fewer circles there is not much to choose from, and one life stands in the middle at once. */
const LEAST = 5;

/**
 * How the lives of the saints are connected. The full constellation opens with all of them at once and a saint in focus
 * for every circle. After that one life is in the middle, whoever belongs to it around it, and beside them stands what
 * connects two people.
 */
export async function Lives({ title, of }: Props) {
  const [{ saints, relations, circles }, night, ...sea] = await Promise.all([getNetwork(), getArt("/art/sky/night.webp"), getArt("/art/land/sea-far.webp"), getArt("/art/land/sea-near.webp")]);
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
  const start = of ?? (shown.length < LEAST ? BABA : undefined);
  const scene = { ties, chart, nameOf: (slug: string) => people.find((person) => person.slug === slug)!.label };
  const both = <Sky,>(reckon: (shape: Shape) => Sky) => ({ compact: reckon(COMPACT), wide: reckon(WIDE) });

  // The question is about two accounts, so it is only asked where both can be read.
  const isTold = start === BABA && ["sri-meher-baba", "bayajibai"].every((slug) => ties.get(BABA)!.get(slug)?.account);
  // On their own page everybody has already read who a saint is.
  const about = of ? undefined : people.find(({ slug }) => slug === start)?.about;

  return (
    <Walk
      title={title}
      night={night}
      sea={sea}
      people={people}
      // Every thread runs from left to right, so all of them hang the same way.
      relations={relations.map(({ between: [one, other], ...relation }): Relation => ({ ...relation, between: chart[one][0] < chart[other][0] ? [one, other] : [other, one] }))}
      circles={of ? circles.filter((circle) => circle.saints.includes(of)) : start ? circles : shown}
      chart={chart}
      start={start}
      // Reckoned here once, because another browser may round differently, and everybody has to begin with the same sky.
      {...(start
        ? { places: both((shape) => arrange({ ...scene, middle: start }, shape)) }
        : { all: both((shape) => overview(shown, scene, shape)) })}
      opening={isTold ? "A young man bows before a procession in Shirdi. A woman carries bread into the woods. Where do their paths meet?" : about}
    />
  );
}
