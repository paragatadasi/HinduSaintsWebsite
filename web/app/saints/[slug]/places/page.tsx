import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Band } from "@/components/frame/band";
import { arrangePaperMap } from "@/components/map/arrange";
import { isDrawn, nameOfPlace, shapeOfPlace } from "@/components/map/drawn";
import { Names } from "@/components/shelves/names";
import { SectionHead } from "@/components/type/section-head";
import { plain } from "@/lib/design/titles";
import { groupBy } from "@/lib/group-by";
import { getPlaces, getReadingsAbout, getSaint, type Place, type Reading, type Saint } from "@/lib/library";
import { Life, type LifePlace } from "./life";

export const metadata: Metadata = { title: "Places" };

/** The places of a saint: on a map of the part of India where they lie, or by name when no position is known. */
export default async function PlacesPage({ params }: PageProps<"/saints/[slug]/places">) {
  const saint = await getSaint((await params).slug);
  if (!saint?.places.length) notFound();
  const [allPlaces, readings] = await Promise.all([getPlaces(), getReadingsAbout("saints", saint.slug)]);
  const places = saint.places.flatMap(({ slug }) => allPlaces.find((place) => place.slug === slug) ?? []);
  const others = (place: Place) => place.saints.filter(({ slug }) => slug !== saint.slug);

  // What can be shown comes first, everything else in the order of the archive.
  const [drawn, unknown] = [places.filter(isDrawn), places.filter((place) => !isDrawn(place))];
  const cards = await Promise.all([...drawn, ...unknown].map(async (place): Promise<LifePlace> => ({
    slug: place.slug,
    href: place.href,
    ...nameOfPlace(place),
    told: saint.moments[place.slug]?.text ?? (tellsOf(saint, place) ? place.summary : undefined),
    shape: shapeOfPlace(place),
    drawn: isDrawn(place),
    others: others(place).map(({ slug, name, href, ground, portrait, dates }) => ({ slug, name, href, ground, portrait, dates })),
    readings: [
      ...(saint.moments[place.slug]?.chapters ?? []).map(({ id, title }) => ({ href: `${saint.href}#${id}`, label: `Read: ${title}` })),
      ...(await getReadingsAbout("places", place.slug)).filter((reading) => readings.some(({ href }) => href === reading.href)).map(linkTo)
    ]
  })));
  return (
    <Band>
      <SectionHead title={`Places in *${whose(saint.shortName)} story*`} />
      {drawn.length > 0
        ? <Life places={cards} view={arrangePaperMap(places)} />
        : <Names of={unknown.map((place) => ({ href: place.href, name: nameOfPlace(place).title, note: nameOfPlace(place).region, saints: others(place) }))} />}
    </Band>
  );
}

/**
 * The sentence about a place often tells of one person there, and in the life of somebody else it would mislead. It means
 * whoever it names, also as "Ma" if only one of them is called so, or whoever is named after the place: Baba in Shirdi.
 */
function tellsOf(saint: Saint, { name, summary = "", saints }: Place) {
  const words = summary.split(/[^\p{L}]+/u);
  const called = groupBy(saints, ({ shortName }) => shortName.split(" ").at(-1)!);
  const named = saints.filter((one) => [one.name, one.shortName, ...one.alsoKnownAs].some((each) => summary.includes(each.replace(/^(?:(?:Sri|Swami|Sant)\s+)+/i, ""))));
  const known = [...named, ...[...called].flatMap(([word, people]) => (people.length === 1 && words.includes(word) ? people : []))];
  const meant = known.length ? known : saints.filter((one) => one.name.includes(name));
  return !meant.length || meant.some(({ slug }) => slug === saint.slug);
}

/** "Baba’s". What stands behind a comma or in brackets is no part of a name in a sentence. */
const whose = (name: string) => `${name.replace(/\s*(?:,.*|\([^)]*\))$/, "")}’s`;

const linkTo = ({ href, title, kind }: Reading) => ({ href, label: `${{ Story: "Read", Journal: "Read", Film: "Watch", Collection: "Open" }[kind]}: ${plain(title)}` });
