import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { Hero } from "@/components/frame/hero";
import { nameOfPlace, shapeOfPlace, spotOfPlace } from "@/components/map/drawn";
import { Locator } from "@/components/map/locator";
import { PlaceMap } from "@/components/map/place-map";
import { distance, type Spot } from "@/components/map/projection";
import { Mounted } from "@/components/pictures/mounted";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { Further } from "@/components/shelves/further";
import { People } from "@/components/shelves/people";
import { PrintShelf } from "@/components/shelves/shelf";
import { Stories } from "@/components/shelves/stories";
import { DraftMark } from "@/components/states/draft-mark";
import { PageOpening } from "@/components/type/page-opening";
import { getPlace, getPlaces, getReadingsAbout, getTraditions, type Place } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getPlaces());

export async function generateMetadata({ params }: PageProps<"/places/[slug]">): Promise<Metadata> {
  const place = await getPlace((await params).slug);
  if (!place) return {};
  const { name, summary, picture } = place;
  return { title: name, description: summary && firstWords(summary), openGraph: { images: picture && [{ url: picture.src, width: picture.width, height: picture.height, alt: picture.alt }] } };
}

/** A place: where it lies, who belongs to it, and what is told about it. Most have a name and one person, and end there. */
export default async function PlacePage({ params }: PageProps<"/places/[slug]">) {
  const place = await getPlace((await params).slug);
  if (!place) notFound();
  const { slug, href, summary, text, saints, traditions, source, draft } = place;
  const [places, allTraditions, readings] = await Promise.all([getPlaces(), getTraditions(), getReadingsAbout("places", slug)]);
  const { title } = nameOfPlace(place);
  const own = allTraditions.filter((tradition) => traditions.some((named) => named.slug === tradition.slug));
  return (
    <>
      <Opening place={place} places={places} />
      {text && <Band width="reading"><Passages page={{ href, title, kind: "Place" }}><Prose text={{ ...text, markdown: textAfter(summary, text.markdown) }} /></Passages></Band>}
      <Stories readings={readings.filter(({ kind }) => kind !== "Collection")} />
      <People saints={saints.map((saint) => (saint.over === title ? { ...saint, over: undefined } : saint))} first={!place.picture} />
      <PrintShelf title={own.length ? "Places and *traditions*" : "More *places*"} traditions={own} places={printsNear(place, places).slice(0, ROW - own.length)} />
      <Further what="places" slug={slug} />
      {source && summary && <Band width="reading"><Sources sources={[source]} /></Band>}
      {draft && <DraftMark />}
    </>
  );
}

/** A place with a print lies there as a print. Without one, the map is the picture. Without either, words are enough. */
function Opening({ place, places }: { place: Place; places: Place[] }) {
  const { slug, href, scope, ground, picture, summary, saints } = place;
  const { title, region } = nameOfPlace(place);
  const spot = spotOfPlace(place);
  const shape = shapeOfPlace(place);
  const over = scope === "state" ? "India" : region;
  const save = <Save item={{ href, title, kind: "Place" }} />;
  if (!picture && !spot && !shape) return <PageOpening title={title} over={over ?? countOf(saints.length)}>{save}</PageOpening>;
  return (
    <Hero
      title={title}
      ground={ground}
      over={over}
      lead={summary}
      picture={picture ? <Mounted of={picture} /> : <PlaceMap slug={slug} spot={spot} shape={shape} others={spotsOf(places.filter((other) => other !== place))} />}
    >
      {picture && spot && <Locator slug={slug} spot={spot} />}
      {save}
    </Hero>
  );
}

/** The opening has already said the first sentence. The text goes on from there. */
function textAfter(opening = "", markdown: string) {
  let read = 0;
  for (const letter of opening) {
    while (markdown[read] === "*") read += 1;
    if (markdown[read] !== letter) return markdown;
    read += 1;
  }
  return markdown.slice(read);
}

const countOf = (saints: number) => (saints === 1 ? "1 saint" : `${saints} saints`);
const spotsOf = (places: Place[]): Spot[] => places.flatMap((place) => spotOfPlace(place) ?? []);

/** Prints in a row on a laptop. */
const ROW = 4;

/** The places that have a print, the nearest first, so there is always somewhere to go on to. */
function printsNear(place: Place, places: Place[]) {
  const here = spotOfPlace(place);
  if (!here) return [];
  return places
    .flatMap((other) => {
      const spot = other.picture && other.slug !== place.slug && spotOfPlace(other);
      return spot ? [{ other, far: distance(spot, here) }] : [];
    })
    .toSorted((one, other) => one.far - other.far)
    .map(({ other }) => other);
}
