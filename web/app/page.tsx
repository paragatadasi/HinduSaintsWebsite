import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Scene } from "@/components/frame/scene";
import { neededIn } from "@/components/landscape/needs";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { Poster } from "@/components/pictures/poster";
import { Lean } from "@/components/type/lean";
import { SectionHead } from "@/components/type/section-head";
import { assorted, centredOn, firstFew, middleOf } from "@/lib/design/assortment";
import { HOURS } from "@/lib/design/landscape";
import { plain } from "@/lib/design/titles";
import { getArt, getCollections, getEssays, getExperiences, getFan, getStories, type Experience, type Reading, type Story } from "@/lib/library";
import { shared } from "@/lib/share";
import { Arrival } from "./_home/arrival";
import { CollectionDeck } from "./_home/collection-deck";
import { Day } from "./_home/day";
import { Greeting } from "./_home/greeting";
import { Panorama, type Stop } from "./_home/panorama";
import { StoryDeck } from "./_home/story-deck";
import styles from "./_home/home.module.css";

export async function generateMetadata(): Promise<Metadata> {
  return { openGraph: shared(await getArt("/art/scenes/river.webp")) };
}

/** Where most people begin. Every part is there only while the library has something for it. */
export default async function HomePage() {
  const [river, saints, stories, collections, experiences, essays] = await Promise.all([
    getArt("/art/scenes/river.webp"), getFan(), getStories(), getCollections(), getExperiences(), getEssays()
  ]);
  const named = collections.slice(0, NAMES);
  return (
    <>
      <Arrival />

      <div className={styles.river}>
        <Scene picture={river} ground="parchment" first>
          <h1 className="type-hero">Step into the <br /><Lean>world of *the saints*</Lean></h1>
          <div className={styles.first}>
            <Action href="/lives-intertwined" tone="accent" line>Lives intertwined</Action>
            <Action href="/saints" line>Meet the saints</Action>
          </div>
        </Scene>
      </div>

      <div className={styles.fan}>
        <Greeting saints={saints}><Action href="/saints" tone="accent" line>All saints</Action></Greeting>
      </div>

      <nav className={`page ${styles.further}`} aria-label="Explore further">
        <h2 className="type-heading"><Lean>Explore *further*</Lean></h2>
        <ul className={styles.ways}>
          <li><Action href="/saints">Saints</Action></li>
          <li><Action href="/traditions">Traditions</Action></li>
          <li><Action href="/map">Map</Action></li>
          <li><Action href="/experiences/constellation">The Constellation of Saints</Action></li>
        </ul>
      </nav>

      {stories.length > 0 && (
        <Band>
          <SectionHead title="Stories"><Action href="/stories" tone="accent">All stories</Action></SectionHead>
          <StoryDeck stories={assorted(stories.toSorted(newestFirst).slice(0, MOST)).map(cardOf)} />
        </Band>
      )}

      {collections.length > 0 && (
        <Band>
          <SectionHead title="Explore the *collections*">{collections.length > NAMES && <Action href="/stories#collections" tone="accent">All collections</Action>}</SectionHead>
          <CollectionDeck collections={centredOn(named[middleOf(named.length)], assorted(named)).map((collection) => ({ ...cardOf(collection), href: collection.href, tagline: collection.opening }))} />
        </Band>
      )}

      <Band width="full" label="Experiences">
        <Panorama stops={await Promise.all(experiences.map(stopOf))}><Day /></Panorama>
      </Band>

      {essays.length > 0 && (
        <Band>
          <SectionHead title="From the *Journal*"><Action href="/journal" tone="accent">All essays</Action></SectionHead>
          <ul className="wall-posters">
            {firstFew(essays, 4).map((essay) => <li key={essay.slug}><Morph of="reading" slug={essay.slug}><Poster reading={essay} /></Morph></li>)}
          </ul>
        </Band>
      )}
    </>
  );
}

/** With more names than this, the posters beside them would be out of sight. The others are on Stories. The one in the middle by its `order` is in front first. */
const NAMES = 7;

/** The newest two dozen are enough to look through, mixed by colour. All of them are on Stories. */
const MOST = 24;
const newestFirst = (left: Story, right: Story) => (right.posted ?? "").localeCompare(left.posted ?? "");

const cardOf = (reading: Reading) => ({ key: reading.slug, name: plain(reading.title), card: <Morph of="reading" slug={reading.slug}><Poster reading={reading} /></Morph> });

const stopOf = async ({ slug, print, ...words }: Experience): Promise<Stop> => ({ ...words, slug, hour: HOURS.indexOf(slug), print: <Picture of={print} fill sizes="4rem" decorative />, needed: await neededIn(slug) });
