import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { Hero } from "@/components/frame/hero";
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
import { getPlaces, getReadingsAbout, getTradition, getTraditions, type Tradition } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { paramsOf } from "@/lib/params";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getTraditions());

export async function generateMetadata({ params }: PageProps<"/traditions/[slug]">): Promise<Metadata> {
  const tradition = await getTradition((await params).slug);
  if (!tradition) return {};
  const { name, summary, picture } = tradition;
  return { title: name, description: summary && firstWords(summary), openGraph: { images: picture && [{ url: picture.src, width: picture.width, height: picture.height, alt: picture.alt }] } };
}

/** Prints in a row on a laptop. */
const ROW = 4;

/** A tradition: what it is devoted to, its people, and where it is at home. Most have a name and a few people. */
export default async function TraditionPage({ params }: PageProps<"/traditions/[slug]">) {
  const tradition = await getTradition((await params).slug);
  if (!tradition) notFound();
  const { slug, href, name, text, saints, source, draft } = tradition;
  const [allPlaces, traditions, readings] = await Promise.all([getPlaces(), getTraditions(), getReadingsAbout("traditions", slug)]);
  const places = allPlaces.filter((place) => tradition.places.some((own) => own.slug === place.slug)).slice(0, ROW);
  // Whichever comes next in the list, so that going on from page to page leads through all of them.
  const own = traditions.findIndex((other) => other.slug === slug);
  const others = [...traditions.slice(own + 1), ...traditions.slice(0, own)].filter(({ picture }) => picture).slice(0, ROW - places.length);
  return (
    <>
      <Opening tradition={tradition} />
      {text && <Band width="reading"><Passages page={{ href, title: name, kind: "Tradition" }}><Prose text={text} /></Passages></Band>}
      <Stories readings={readings.filter(({ kind }) => kind !== "Collection")} />
      <People saints={saints} first={!tradition.picture} />
      <PrintShelf title={places.length ? "Places and *traditions*" : "More *traditions*"} places={places} traditions={others} />
      <Further what="traditions" slug={slug} />
      {source && <Band width="reading"><Sources sources={[source]} /></Band>}
      {draft && <DraftMark />}
    </>
  );
}

/** With a print, a coloured ground. Without one, words are enough. */
function Opening({ tradition: { href, name, over, ground, picture, summary, saints } }: { tradition: Tradition }) {
  const save = <Save item={{ href, title: name, kind: "Tradition" }} />;
  return picture
    ? <Hero title={name} ground={ground} over={over} lead={summary} picture={<Mounted of={picture} />}>{save}</Hero>
    : <PageOpening title={name} over={over ?? (saints.length === 1 ? "1 saint" : `${saints.length} saints`)} lead={summary}>{save}</PageOpening>;
}
