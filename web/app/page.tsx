import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Scene } from "@/components/frame/scene";
import { Encounter } from "@/components/movement/encounter";
import { Crop } from "@/components/pictures/crop";
import { EssayPrint } from "@/components/pictures/essay-print";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { PullQuote } from "@/components/reading/pull-quote";
import { Lean } from "@/components/type/lean";
import { SectionHead } from "@/components/type/section-head";
import { assorted } from "@/lib/design/assortment";
import { plain } from "@/lib/design/titles";
import { getArt, getCollections, getEssays, getExperiences, getGreeting, getSaint, getStories, type Reading, type Story } from "@/lib/library";
import { shared } from "@/lib/share";
import { Arrival } from "./_home/arrival";
import { CollectionDeck } from "./_home/collection-deck";
import { Panorama } from "./_home/panorama";
import { worldOf } from "./_home/panel";
import { StoryDeck } from "./_home/story-deck";
import { Voices } from "./_home/voices";
import styles from "./_home/home.module.css";

export async function generateMetadata(): Promise<Metadata> {
  return { openGraph: shared(await getArt("/art/scenes/river.webp")) };
}

/** Where most people begin. Every part is there only while the library has something for it. */
export default async function HomePage() {
  const [river, greeting, stories, collections, experiences, essays, voices] = await Promise.all([
    getArt("/art/scenes/river.webp"), getGreeting(), getStories(), getCollections(), getExperiences(), getEssays(), getVoices()
  ]);
  return (
    <>
      <Arrival />

      <div className={styles.river}>
        <Scene picture={river} ground="paper" first>
          <h1 className={`type-hero ${styles.title}`}><Lean>{"Step into the world\u00a0of *the saints*"}</Lean></h1>
          <div className={styles.first}>
            <Action href="/lives-intertwined" tone="accent" line>Lives intertwined</Action>
            <Action href="/saints" line>Meet the saints</Action>
          </div>
        </Scene>
      </div>

      <div className={styles.fan}>
        <Encounter saints={greeting}><Action href="/saints" arrow="right">All saints</Action></Encounter>
      </div>

      <nav className={`page ${styles.further}`} aria-label="Explore further">
        <h2 className="type-heading"><Lean>Explore *further*</Lean></h2>
        <ul className={styles.ways}>
          <li><Action href="/saints">Saints</Action></li>
          <li><Action href="/traditions">Traditions</Action></li>
          <li><Action href="/map">Maps</Action></li>
          <li><Action href="/lives-intertwined">Lives intertwined</Action></li>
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
          <CollectionDeck collections={assorted(collections.slice(0, NAMES)).map((collection) => ({ ...cardOf(collection), href: collection.href, tagline: collection.opening }))} />
        </Band>
      )}

      <Band width="full" label="Experiences">
        <Panorama worlds={experiences.map(worldOf)} />
      </Band>

      {essays.length > 0 && (
        <Band>
          <SectionHead title="From the *Journal*"><Action href="/journal" tone="accent">All essays</Action></SectionHead>
          <ul className={`row ${styles.essays}`}>
            {essays.slice(0, 3).map(({ slug, title, href, text, opening = "", picture }) => <li key={slug}><EssayPrint title={title} href={href} over={`${text.minutes} min read`} opening={opening} picture={picture} /></li>)}
          </ul>
        </Band>
      )}

      {voices.length === PLACES && (
        <Band ground="sand" label="In their own words">
          <Voices voices={voices} />
        </Band>
      )}
    </>
  );
}

/** With more names than this, the posters beside them would be out of sight. The others are on Stories. */
const NAMES = 7;

/** The newest two dozen are enough to look through, mixed by colour. All of them are on Stories. */
const MOST = 24;
const newestFirst = (left: Story, right: Story) => (right.posted ?? "").localeCompare(left.posted ?? "");

const cardOf = (reading: Reading) => ({ key: reading.slug, name: plain(reading.title), card: <Morph of="reading" slug={reading.slug}><Poster reading={reading} /></Morph> });

/** People whose own words are in the library. The wheel has four places, and the last names step in for drafts. */
const PLACES = 4;
const VOICES = ["sri-anandamoyi-ma", "sri-sitaramdas-omkarnath", "sri-sarada-devi", "sri-shirdi-sai-baba", "sri-paramahansa-ramakrishna-2", "sri-rang-avadhoot", "sri-samarth-ramdas"];

async function getVoices() {
  const saints = await Promise.all(VOICES.map(getSaint));
  return saints.flatMap((saint) => {
    if (!saint?.href || !saint.portrait || !saint.words.length) return [];
    const { slug, href, name, shortName, portrait, words } = saint;
    const crop = { of: portrait, framing: "cover", sizes: "(width < 720px) 55vw, 24rem", decorative: true } as const;
    return [{
      key: slug,
      name,
      href,
      print: <Crop {...crop} print={{ ground: "parchment", toned: true }} />,
      portrait: <Crop {...crop} print={portrait} />,
      words: <PullQuote words={words[0]} by={shortName}><Action href={`/sit/${slug}`} tone="accent" line>Sit with {shortName}</Action></PullQuote>
    }];
  }).slice(0, PLACES);
}
