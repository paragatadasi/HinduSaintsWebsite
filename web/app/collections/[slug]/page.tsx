import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { PosterOpening } from "@/components/frame/poster-opening";
import { Remember } from "@/components/frame/remember";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { LineShelf, PrintShelf, SaintShelf } from "@/components/shelves/shelf";
import { DraftMark } from "@/components/states/draft-mark";
import { Lean } from "@/components/type/lean";
import { SectionHead } from "@/components/type/section-head";
import { worldOf } from "@/lib/design/pilgrimages";
import { plain } from "@/lib/design/titles";
import { getCollection, getCollections, getEssays, getStories, type Collection, type Pilgrimage } from "@/lib/library";
import { paramsOf } from "@/lib/params";
import { shared } from "@/lib/share";
import { sourcesOf } from "@/lib/sources";
import { arrangeWeek } from "@/lib/week";
import { Readings } from "./readings";
import styles from "./week.module.css";

export const ensureStatic = "navigation";
export const generateStaticParams = async () => paramsOf(await getCollections());

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return {};
  const { title, opening, picture } = collection;
  return { title: plain(title), description: opening, openGraph: shared(picture) };
}

/** A week of posts: its introduction, the stories and essays that came out of it, and everything else it told. */
export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const { href, title, kind, opening, text, saints, places, traditions, pilgrimage, draft } = collection;
  const readings = await readingsOf(collection);
  const sources = sourcesOf(collection);
  const { introduction, parts } = arrangeWeek(text.markdown, readings.map((reading) => reading.text.markdown));
  const prose = (markdown: string, initial?: boolean) => <Prose text={{ ...text, markdown }} initial={initial} />;
  return (
    <>
      <PosterOpening reading={collection} lead={opening}><Save item={{ href, title, kind }} /></PosterOpening>
      <Band width="full">
        <Passages page={{ href, title, kind }}>
          <div className={styles.week}>
            {introduction && <div className="page-reading">{prose(introduction, true)}</div>}
            {readings.length > 0 && (
              <section className={`page ${styles.begin}`}>
                <h2 className="type-title"><Lean>Where to *begin*</Lean></h2>
                <ul>{readings.map((reading) => <li key={reading.href}><Morph of="reading" slug={reading.slug}><Poster reading={reading} /></Morph></li>)}</ul>
              </section>
            )}
            {parts.map((part) => (
              <section key={part.id} id={part.id} className={`page-reading ${styles.part}`}>
                {part.readings.length > 0
                  ? <Readings title={part.title} before={part.markdown && prose(part.markdown)} readings={part.readings.map((reading) => ({ title: reading.title, minutes: reading.minutes, text: prose(reading.markdown) }))} />
                  : <><SectionHead title={part.title} />{prose(part.markdown)}</>}
              </section>
            ))}
          </div>
        </Passages>
      </Band>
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

/** The stories in the order they are meant to be read, then the essays. */
async function readingsOf({ stories, readings }: Collection) {
  const [allStories, allEssays] = await Promise.all([getStories(), getEssays()]);
  return [...stories, ...readings].flatMap(({ href }) => allStories.find((story) => story.href === href) ?? allEssays.find((essay) => essay.href === href) ?? []);
}
