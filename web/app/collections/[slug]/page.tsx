import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { Part } from "@/components/frame/part";
import { PosterOpening } from "@/components/frame/poster-opening";
import { Remember } from "@/components/frame/remember";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { People } from "@/components/shelves/people";
import { LineShelf } from "@/components/shelves/shelf";
import { PosterWall, PrintWall } from "@/components/shelves/walls";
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

/** A theme: a few words to enter it, the essays and stories that belong to it in the order an editor gave them, and then whom and where they lead to. */
export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const { href, title, kind, opening, text, essays, stories, places, traditions, pilgrimage, draft } = collection;
  const item = { href, title, kind };
  const saints = collection.saints.filter((saint) => saint.href);
  const sources = sourcesOf(collection);
  return (
    <>
      <PosterOpening reading={collection} lead={opening}><Save item={item} /></PosterOpening>
      <Band width="reading"><Passages page={item}><Prose text={text} initial /></Passages></Band>
      {essays.length + stories.length > 0 && <Part title={!essays.length ? "Stories" : stories.length ? "Stories and *essays*" : "Essays"}><PosterWall of={[...essays, ...stories]} /></Part>}
      {pilgrimage && <Way of={pilgrimage} />}
      {saints.length > 0 && <Part title="Saints"><People saints={saints} /></Part>}
      {places.length + traditions.length > 0 && <Part title="Places and *traditions*"><PrintWall of={[...places, ...traditions]} /></Part>}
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
