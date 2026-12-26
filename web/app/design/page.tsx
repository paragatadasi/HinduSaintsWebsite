import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { Choices } from "@/components/actions/choices";
import { IconButton } from "@/components/actions/icon-button";
import { Save } from "@/components/actions/save";
import { SearchField } from "@/components/actions/search-field";
import { SunButton } from "@/components/actions/sun-button";
import { Band } from "@/components/frame/band";
import { Bar } from "@/components/frame/bar";
import { Hero } from "@/components/frame/hero";
import { Scene } from "@/components/frame/scene";
import { Icon, type IconName } from "@/components/icon";
import { arrangePaperMap } from "@/components/map/arrange";
import { spotOfPlace } from "@/components/map/drawn";
import { Locator } from "@/components/map/locator";
import { PlaceMap } from "@/components/map/place-map";
import { Rail } from "@/components/movement/rail";
import { Arch } from "@/components/pictures/arch";
import { Cover } from "@/components/pictures/cover";
import { Crop } from "@/components/pictures/crop";
import { EssayPrint } from "@/components/pictures/essay-print";
import { Face } from "@/components/pictures/face";
import { Film } from "@/components/pictures/film";
import { Gallery } from "@/components/pictures/gallery";
import { Medallion } from "@/components/pictures/medallion";
import { Mounted } from "@/components/pictures/mounted";
import { Post } from "@/components/pictures/post";
import { Poster } from "@/components/pictures/poster";
import { Outline } from "@/components/reading/outline";
import { Passages } from "@/components/reading/passages";
import { Notes } from "@/components/reading/notes";
import { Prose } from "@/components/reading/prose";
import { PullQuote } from "@/components/reading/pull-quote";
import { Sources } from "@/components/reading/sources";
import { FindableWall } from "@/components/shelves/findable-wall";
import { Around } from "@/components/shelves/around";
import { Names } from "@/components/shelves/names";
import { People } from "@/components/shelves/people";
import { LineShelf, PrintShelf, ReadingShelf, SaintShelf } from "@/components/shelves/shelf";
import { Stories } from "@/components/shelves/stories";
import { Empty } from "@/components/states/empty";
import { Lean } from "@/components/type/lean";
import { LifeDates } from "@/components/type/life-dates";
import { PageOpening } from "@/components/type/page-opening";
import { SectionHead } from "@/components/type/section-head";
import { Afloat } from "@/components/water/afloat";
import { leaningName } from "@/lib/design/names";
import { firstWords } from "@/lib/library/text";
import { getArt, getCollections, getEssays, getGreeting, getLines, getPlaces, getSaint, getSaints, getStories, getTraditions, pickSaints, type Saint } from "@/lib/library";
import { isPreview } from "@/lib/stage";
import { Choosing, Decks, OnTheMap } from "./decks";
import styles from "./design.module.css";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const VOICES = {
  display: "Step into the world", hero: "Words beside a large picture", title: "The name of a section", chapter: "Under the neem tree", heading: "The name of a print",
  name: "A name in a list", lead: "The sentence below a title says what waits here.", reading: "Anything longer than a paragraph is set in this size, in lines of about seventy letters.",
  body: "Descriptions and captions.", action: "What can be touched", small: "15 October 1918", caps: "Story · Shirdi"
};
const GROUNDS = ["paper", "parchment", "sand", "oxblood", "ochre", "teal", "forest", "night", "terracotta", "madder", "celadon"];
const POSTER_GROUNDS = ["marigold", "blush", "clay", "vermilion", "rose", "plum", "indigo", "sky", "petrol"];
const ICONS: IconName[] = ["arrow-left", "arrow-right", "arrow-down", "arrow-out", "search", "bookmark", "bookmark-filled", "play", "close", "again", "plus", "life", "connections", "places", "stories", "experiences", "lotus"];

/** Covers that are hard to set: the longest name, the shortest, no face found, no portrait at all. */
const HARD = ["sri-shirdi-sai-baba", "sri-yogiji-maharajbaps-4th-guru-after-swaminarayn", "sri-sri-108-parampujya-mahant-sri-lakshman-dasji-maharaj", "sri-bhakta-ramadasu", "sri-anandamoyi-ma", "sri-ramana-maharishi"];

/** Places that are hard to draw: three with prints that lie close together, and two without. */
const MAPPED = ["shirdi", "morgaon", "kedgaon-bet-in", "pune-india", "kolhapur"];

/** Every component in its states, with real records. Only on the preview stage. */
export default async function DesignPage() {
  if (!isPreview) notFound();
  const saints = await getSaints();
  const hard = await pickSaints(HARD);
  const wall = [...hard, ...saints.filter(({ slug }) => !HARD.includes(slug)).slice(0, 12)];
  const baba = hard[0];
  const blank: Saint = { ...saints[4], slug: "blank", portrait: undefined };
  const [stories, collections, essays, places, traditions] = await Promise.all([getStories(), getCollections(), getEssays(), getPlaces(), getTraditions()]);
  const [printed, unprinted] = [places.filter(({ picture }) => picture), places.filter(({ picture }) => !picture)];
  const film = stories.find((story) => story.film);
  const life = await getSaint("sri-shirdi-sai-baba");
  const many = await getSaint("sri-chaitanya-mahaprabhu");
  return (
    <>
      <PageOpening title="Design *system*" over="Only on the preview stage" lead="Every part of the site, once, in all its states. Look here before you build something new.">
        <Action href="#covers" arrow="down" tone="accent">Covers</Action>
      </PageOpening>

      <Band>
        <SectionHead title="Twelve *voices*" />
        <dl className={styles.voices}>
          {Object.entries(VOICES).map(([voice, words]) => <div key={voice}><dt className="type-small quiet">{voice}</dt><dd className={`type-${voice}`}>{words}</dd></div>)}
        </dl>
      </Band>

      <Band>
        <SectionHead title="All *grounds*" />
        <div className={styles.grounds}>
          {[...GROUNDS, ...POSTER_GROUNDS].map((ground) => (
            <div key={ground} data-ground={ground} className={styles.ground}>
              <p className="type-caps quiet">{ground}</p>
              <p className="type-heading">Keep Shama <em>with you</em></p>
              <p className="type-body quiet">What can wait: dates, notes, kinds.</p>
              <Action href="/design" tone="accent" line>What can be touched</Action>
            </div>
          ))}
        </div>
      </Band>

      <Band>
        <SectionHead title="Things to *touch*"><Action href="/design" tone="accent">Everything</Action></SectionHead>
        <Row>
          <Action href="/design">Plain</Action><Action href="/design" tone="accent">Accent</Action><Action href="/design" tone="quiet">Quiet</Action><Action href="/design" line>With a line</Action>
          <Action href="/design" arrow="right">All saints</Action><Action href="/design" arrow="left">Back</Action><Action href="#covers" arrow="down">Read his life</Action><Action href="https://hindusaints.org">Another website</Action><Action disabled arrow="right">Not now</Action>
        </Row>
        <Row><Save item={{ href: "/design", title: "Design system", kind: "Page" }} /><Save bare item={{ href: "/design#bare", title: "Bare", kind: "Page" }} /><IconButton icon="arrow-left" label="Back" /><IconButton icon="arrow-right" label="On" ring /><IconButton icon="close" label="Close" ring disabled /><SunButton><span>Encounter <em>a saint</em></span></SunButton></Row>
        <Row><Choices label="Shown" chosen="/design" options={[{ label: "All", value: "/design" }, { label: "Read", value: "/stories" }, { label: "Watch", value: "/journal" }]} /></Row>
        <div className={styles.narrow}><SearchField label="Search saints" name="q" /></div>
        <Row>{ICONS.map((name) => <span key={name} className={styles.icon} title={name}><Icon name={name} /></span>)}</Row>
      </Band>

      <Bar>
        <Choices label="Ways to see this page" chosen="/design" options={[{ label: "Portraits", value: "/design" }, { label: "Timeline", value: "/timeline" }]} />
        <Action href="#covers" arrow="down" tone="quiet">Find a saint</Action>
      </Bar>

      <FindableWall
        id="covers"
        title="A wall to *search*"
        label="Search saints"
        none="No saint by that name on this wall."
        wall="wall"
        items={[...wall.slice(0, 6), blank, ...wall.slice(6)].map((saint) => ({ key: saint.slug, title: saint.name, names: saint.alsoKnownAs, card: <Cover saint={saint} /> }))}
      />

      <Band width="wide">
        <SectionHead title="Every *poster*" />
        <ul className="wall-posters">{[...stories, ...collections].map((reading) => <li key={reading.href}><Poster reading={reading} /></li>)}</ul>
      </Band>

      <Band width="full" label="Decks"><Decks greeting={await getGreeting()} saints={wall} /></Band>

      <Band>
        <SectionHead title="Something to *choose*" />
        <Choosing places={printed.slice(0, 8).flatMap(({ slug, name, href, region, summary, picture }) => (picture ? [{ slug, name, href, region, summary, picture }] : []))} />
      </Band>

      <Band>
        <SectionHead title="Places on a *map*" />
        <OnTheMap view={arrangePaperMap(places.filter(({ slug }) => MAPPED.includes(slug)))} saints={wall.slice(0, 6)} />
      </Band>

      <Band>
        <SectionHead title="Faces and *lines*" />
        <Row>{wall.slice(0, 6).map((saint) => <Medallion key={saint.slug} name={saint.name} portrait={saint.portrait} />)}<Medallion name={blank.name} ground="teal" /><Medallion name={baba.name} portrait={baba.portrait} size="var(--size-sun)" printed /></Row>
        <Row>{[...wall.slice(0, 11), blank].map((saint) => <span key={saint.slug} className={styles.stamp}><Face name={saint.name} portrait={saint.portrait} /></span>)}</Row>
      </Band>

      <Band ground="teal">
        <SectionHead title="On the *water*" />
        <div className={styles.water}>{[hard[4], hard[2], blank].map((saint) => <Afloat key={saint.slug} saint={saint} size="var(--size-sun)" />)}</div>
      </Band>

      <SaintShelf title="A shelf of *saints*" saints={wall.slice(5, 11)} tool={<Action href="/saints" arrow="right">All saints</Action>} />
      <ReadingShelf title="A shelf of *readings*" readings={[...stories.slice(0, 2), ...essays.slice(0, 1), ...collections.slice(0, 1)]} />
      <PrintShelf title="Places and *traditions*" places={[...printed.slice(0, 5), unprinted[0]]} traditions={traditions.filter(({ picture }) => picture).slice(0, 2)} />
      <LineShelf title="A shelf of *lines*" lines={await getLines([baba, stories[0], essays[0], printed[0], traditions[0], collections[0]])} />
      <Around of={stories.find(({ echoes, collections: weeks }) => echoes.length && weeks.length) ?? stories[0]} people="In this *story*" />
      <SaintShelf title="An empty shelf is not there" saints={[]} />
      <Band><SectionHead title="Without a *picture*" /><Names of={traditions.filter(({ picture }) => !picture).slice(0, 6).map(({ href, name, saints: people }) => ({ href, name, note: people[0]?.name, saints: people }))} /></Band>
      <Stories readings={stories.slice(0, 1)} />
      <People saints={hard.slice(4, 6)} />

      <Band>
        <SectionHead title="From the *Journal*" />
        <div className="row">{essays.slice(0, 3).map((essay) => <EssayPrint key={essay.slug} title={essay.title} href={essay.href} over={essay.promise} opening={essay.opening ?? ""} picture={essay.picture} />)}</div>
      </Band>
      <Band width="wide"><Rail title="A *rail*">{stories.slice(0, 7).map((story) => <div key={story.slug} className={styles.onRail}><Poster reading={story} /></div>)}</Rail></Band>
      {many && <Band><Gallery title="A *gallery*" name={many.name} pictures={many.gallery} /></Band>}

      <Band>
        <SectionHead title="Doors and *films*" />
        <div className={styles.doors}>
          <Arch title="Eight *temples*" href="/experiences/ashtavinayak" picture={await getArt("/art/scenes/arch-ashtavinayak.webp")} action="Walk to eight temples" />
          <Arch title="Twelve *forests*" href="/experiences/twelve-forests" picture={await getArt("/art/scenes/arch-twelve-forests.webp")} action="Wander through twelve forests" />
          {film && <div><Film film={film.film!} title={film.title} /></div>}
        </div>
      </Band>

      <Band>
        <SectionHead title="From *Instagram*" />
        {life?.posts.slice(0, 1).map((post) => <Post key={post.id} post={post} />)}
      </Band>

      <Band width="full" label="A landscape">
        <Scene ground="paper" picture={await getArt("/art/scenes/river.webp")}>
          <p className="type-hero"><Lean>Words in a *landscape*</Lean></p>
          <Action href="/saints" arrow="right">Meet the saints</Action>
        </Scene>
      </Band>

      {places.filter(({ slug }) => slug === "arunachala" || slug === "alandi").map(({ slug, name, region, ground, picture, ...place }) => (
        <Hero
          key={slug}
          title={name}
          ground={ground}
          over={region}
          picture={picture ? <Mounted of={picture} slug={slug} /> : <PlaceMap slug={slug} spot={spotOfPlace({ slug, ...place })} others={[]} />}
        >
          {picture && <Locator slug={slug} spot={spotOfPlace({ slug, ...place })!} />}
        </Hero>
      ))}

      {[baba, hard[2], blank].map((saint) => (
        <Hero
          key={saint.slug}
          title={leaningName(saint.name)}
          ground={saint.ground}
          picture={saint.portrait && <Crop of={saint.portrait} framing="opening" sizes="(width < 720px) 100vw, 50vw" print={saint.portrait} />}
          over={<LifeDates born={saint.born?.text} samadhi={saint.samadhi?.text} />}
          lead={saint.summary && firstWords(saint.summary)}
          facts={[{ label: "Place", value: saint.places[0]?.name }, { label: "Tradition", value: saint.traditions[0]?.name }].filter((fact) => fact.value)}
        >
          <Action href="#text" arrow="down">Read his life</Action><Action href="/design">Sit with me</Action><Save bare item={{ href: `/design#${saint.slug}`, title: saint.name, kind: "Saint" }} />
        </Hero>
      ))}

      <Band width="reading" id="text">
        {life?.life && <Outline chapters={life.life.chapters} />}
        <Passages page={{ href: "/design", title: "Design system", kind: "Page" }}>
          <Prose initial text={{ markdown: SAMPLE, saints: Object.fromEntries(hard.map((saint) => [saint.slug, saint])) }} />
        </Passages>
        <PullQuote words={{ text: "What is new in the world? *Nothing.*\nWhat is old in the world? *Nothing.*", source: { title: "A source is always named" } }} by="Shirdi Sai Baba" />
        <Notes notes={["Another source gives 1854.", "One account says that it was *evening*."]} />
        <Sources sources={[{ title: "Wikipedia", href: "https://en.wikipedia.org", note: "With a note that says what it was used for." }]} />
      </Band>

      <Band ground="sand" width="reading"><PullQuote words={{ text: "The same words on another ground", source: { title: "Source" } }} /></Band>
      <Band ground="night"><Empty title="Nothing *here* yet"><p>One sentence says why.</p><Action href="/saints" arrow="right" tone="accent">Meet the saints</Action></Empty></Band>
    </>
  );
}

const Row = ({ children }: { children: ReactNode }) => <div className={styles.line}>{children}</div>;

const SAMPLE = `His teachings were a unique blend. He did not identify strictly with one religion but instead preached a universal message of love, compassion, and unity. His approach was deeply spiritual, urging people to look beyond external differences.

## Under the neem tree

One night[¹](#note-1) the boy left the ashram and reached the small village of [Shirdi](/places/shirdi). For some time[²](#note-2) he lived there, meditating motionless under a tree.

![Sri Shirdi Sai Baba](saint:sri-shirdi-sai-baba)

> Trust in the Guru fully. That is the only sadhana.
>
> — Said to a devotee

A list keeps its numbers:

1. Absence of egoism
2. Absence of jealousy
3. Untiring service

### A smaller step

- One thing
- And **another** thing in *italics*`;
