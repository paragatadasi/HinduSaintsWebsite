import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { PosterOpening } from "@/components/frame/poster-opening";
import { Remember } from "@/components/frame/remember";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { LineShelf, PrintShelf, ReadingShelf, SaintShelf } from "@/components/shelves/shelf";
import { Stories } from "@/components/shelves/stories";
import { DraftMark } from "@/components/states/draft-mark";
import { worldOf } from "@/lib/design/pilgrimages";
import { plain } from "@/lib/design/titles";
import { getCollection, getCollections, type Pilgrimage } from "@/lib/library";
import { paramsOf } from "@/lib/params";
import { shared } from "@/lib/share";
import { sourcesOf } from "@/lib/sources";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getCollections());

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return {};
  const { title, opening, picture } = collection;
  return { title: plain(title), description: opening, openGraph: shared(picture) };
}

/** A theme: a few words to enter it, the essays and stories that belong to it, and then whom and where they lead to. */
export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const { href, title, kind, opening, text, essays, stories, saints, places, traditions, pilgrimage, draft } = collection;
  const item = { href, title, kind };
  const sources = sourcesOf(collection);
  return (
    <>
      <PosterOpening reading={collection} lead={opening}><Save item={item} /></PosterOpening>
      <Band width="reading"><Passages page={item}><Prose text={text} initial /></Passages></Band>
      <ReadingShelf title="*Essays*" readings={essays} />
      <Stories readings={stories} headed />
      {pilgrimage && <Way of={pilgrimage} />}
      <SaintShelf title="Key *saints*" saints={saints.filter((saint) => saint.href)} />
      <PrintShelf title="Places and *traditions*" places={places} traditions={traditions} />
      {sources.length > 0 && <Band width="reading"><Sources sources={sources} /></Band>}
      <Remember reading={href} />
      {draft && <DraftMark />}
    </>
  );
}

/** The stops of a pilgrimage, each of them a way in. The Return is only found on the way. */
const Way = ({ of: { slug, href, title, stops } }: { of: Pilgrimage }) => (
  <LineShelf
    title={title}
    tool={<Action href={href} arrow="right" tone="accent">Enter the pilgrimage</Action>}
    lines={stops.filter(({ number }) => number).map((stop) => ({ href: `${href}#${stop.slug}` as typeof href, title: stop.title, over: stop.subtitle ?? "", ground: worldOf(slug).ground, picture: stop.picture }))}
  />
);
