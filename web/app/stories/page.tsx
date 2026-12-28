import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Rail } from "@/components/movement/rail";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Empty } from "@/components/states/empty";
import { PageOpening } from "@/components/type/page-opening";
import { plain } from "@/lib/design/titles";
import { getCollections, getEssays, getStories, type Story } from "@/lib/library";
import { shared } from "@/lib/share";
import { JournalLine } from "./journal-line";
import { StoryWall } from "./story-wall";
import styles from "./stories.module.css";

export const generateMetadata = async (): Promise<Metadata> => ({ title: "Stories", description: "Stories from the lives of the saints.", openGraph: await shared("stories") });

export default async function StoriesPage() {
  const [stories, collections, essays] = await Promise.all([getStories(), getCollections(), getEssays()]);
  if (!stories.length && !collections.length && !essays.length) return <NothingYet />;
  return (
    <>
      <PageOpening title="Stories" lead={`Read ${stories.some(({ kind }) => kind === "Film") ? "or watch " : ""}stories from the lives of the saints.`}>
        {stories.length > 0 && <Action href="#all-stories" arrow="down" tone="accent">Browse all stories</Action>}
      </PageOpening>
      {(collections.length > 0 || essays.length > 0) && (
        <Band>
          {collections.length > 0 && <Rail title="Collections" id="collections">{collections.map((collection, index) => (
            <div key={collection.slug} className={styles.collection}><Morph of="reading" slug={collection.slug}><Poster reading={collection} sizes="(width < 720px) 52vw, 16rem" first={index < 5} /></Morph></div>
          ))}</Rail>}
          {essays.length > 0 && <JournalLine essays={essays} />}
        </Band>
      )}
      {stories.length > 0 && <StoryWall stories={stories.map((story) => ({ ...findable(story), key: story.slug, film: story.kind === "Film", card: <Morph of="reading" slug={story.slug}><Poster reading={story} sizes="(width < 720px) 45vw, 20rem" /></Morph> }))} />}
    </>
  );
}

const NothingYet = () => (
  <Empty title="Stories *still to be told*" level={1}>
    <p>The first ones are being written. The saints they are about are here already.</p>
    <Action href="/saints" arrow="right" tone="accent">Meet the saints</Action>
  </Empty>
);

/** Somebody may remember the title, whose story it is, or where it happens. */
const findable = ({ title, over, saints, places, traditions }: Story) => ({
  title: plain(title),
  names: over ? [over] : [],
  about: [...saints.flatMap(({ name, shortName }) => [name, shortName]), ...places.map(({ name }) => name), ...traditions.map(({ name }) => name)]
});
