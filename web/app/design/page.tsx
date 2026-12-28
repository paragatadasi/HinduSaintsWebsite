import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { Button } from "@/components/actions/button";
import { Choices } from "@/components/actions/choices";
import { IconButton } from "@/components/actions/icon-button";
import { PageLink } from "@/components/actions/page-link";
import { PageTools } from "@/components/actions/page-tools";
import { Save } from "@/components/actions/save";
import { SearchField } from "@/components/actions/search-field";
import { SunButton } from "@/components/actions/sun-button";
import { Field, LongField } from "@/components/forms/field";
import { Picks } from "@/components/forms/picks";
import { Problem } from "@/components/forms/problem";
import { Tick } from "@/components/forms/tick";
import { Band } from "@/components/frame/band";
import { Bar } from "@/components/frame/bar";
import { Hero } from "@/components/frame/hero";
import { LargeSun } from "@/components/frame/large-sun";
import { Part } from "@/components/frame/part";
import { PrintOpening } from "@/components/frame/print-opening";
import { Scene } from "@/components/frame/scene";
import { Icon, type IconName } from "@/components/icon";
import { nameOfPlace, spotOfPlace } from "@/components/map/drawn";
import { PlaceMap } from "@/components/map/place-map";
import { placePictures } from "@/components/map/placing";
import { INDIA } from "@/components/map/projection";
import { BUNDLE } from "@/components/map/reach";
import type { SaintsPlace } from "@/components/map/saints-map";
import { lifeOf } from "@/components/map/years";
import { Rail } from "@/components/movement/rail";
import { Doorway } from "@/components/landscape/doorway";
import { Entrance } from "@/components/landscape/entrance";
import { Arch } from "@/components/pictures/arch";
import { Cover } from "@/components/pictures/cover";
import { Crop } from "@/components/pictures/crop";
import { Face } from "@/components/pictures/face";
import { Film } from "@/components/pictures/film";
import { Gallery } from "@/components/pictures/gallery";
import { Medallion } from "@/components/pictures/medallion";
import { Picture } from "@/components/pictures/picture";
import { Post } from "@/components/pictures/post";
import { Poster } from "@/components/pictures/poster";
import { Slides } from "@/components/pictures/slides";
import { Outlined } from "@/components/reading/outlined";
import { Passages } from "@/components/reading/passages";
import { Notes } from "@/components/reading/notes";
import { Prose } from "@/components/reading/prose";
import { PullQuote } from "@/components/reading/pull-quote";
import { Sources } from "@/components/reading/sources";
import { FindableWall } from "@/components/shelves/findable-wall";
import { Around } from "@/components/shelves/around";
import { Doors } from "@/components/shelves/doors";
import { Names } from "@/components/shelves/names";
import { People } from "@/components/shelves/people";
import { LineShelf } from "@/components/shelves/shelf";
import { Told } from "@/components/shelves/told";
import { PosterWall, PrintWall } from "@/components/shelves/walls";
import { Empty } from "@/components/states/empty";
import { Lean } from "@/components/type/lean";
import { LifeDates } from "@/components/type/life-dates";
import { PageOpening } from "@/components/type/page-opening";
import { SectionHead } from "@/components/type/section-head";
import { floatingLights } from "@/components/water/floating";
import { Lights } from "@/components/water/lights";
import { getLilies } from "@/components/water/lilies";
import { Lotus } from "@/components/water/lotus";
import { Ripples } from "@/components/water/ripples";
import { HOURS } from "@/lib/design/landscape";
import { leaningName } from "@/lib/design/names";
import { flowersFor } from "@/lib/design/pond";
import { kindsOf } from "@/lib/design/poster-label";
import { entranceTo } from "@/lib/library/doors";
import { firstWords } from "@/lib/library/text";
import { getArt, getCollections, getEssay, getEssays, getFan, getLines, getPlaces, getSaint, getSaints, getStories, getTraditions, pickSaints, type Place, type Saint } from "@/lib/library";
import { isPreview } from "@/lib/stage";
import { Choosing, Decks, OnALeaf, OnASheet, OnTheMap } from "./decks";
import styles from "./design.module.css";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const VOICES = {
  display: "Step into the world", hero: "Words beside a large picture", title: "The name of a section", chapter: "Under the neem tree", heading: "The name of a print",
  name: "A name in a list", lead: "The sentence below a title says what waits here.", reading: "Anything longer than a paragraph is set in this size, in lines of about seventy letters.",
  body: "Descriptions and captions.", action: "What can be touched", small: "15 October 1918", caps: "Story · Shirdi"
};
const GROUNDS = ["paper", "linen", "parchment", "sand", "charcoal", "dawn", "sunset", "oxblood", "ochre", "teal", "forest", "night", "terracotta", "madder", "celadon"];
const POSTER_GROUNDS = ["marigold", "blush", "clay", "vermilion", "rose", "plum", "indigo", "sky", "petrol"];
const ICONS: IconName[] = ["arrow-left", "arrow-right", "arrow-down", "arrow-out", "check", "share", "link", "speech", "instagram", "search", "bookmark", "bookmark-filled", "play", "close", "again", "plus", "life", "connections", "places", "stories", "experiences", "saint", "temple", "lamp", "sun", "dawn", "dusk", "night", "lotus"];

/** Covers that are hard to set: the longest name, the shortest, no face found, no portrait at all. */
const HARD = ["sri-shirdi-sai-baba", "sri-yogiji-maharajbaps-4th-guru-after-swaminarayn", "sri-sri-108-parampujya-mahant-sri-lakshman-dasji-maharaj", "sri-bhakta-ramadasu", "sri-anandamoyi-ma", "sri-ramana-maharishi"];

/** Places that are hard to draw: four that lie close together, a long name at the edge, and one where nobody is known. */
const MAPPED = ["shirdi", "morgaon", "kedgaon-bet-in", "pune", "thiruvananthapuram", "amarnath"];

/** Every component in its states, with real records. Only on the preview stage. */
export default async function DesignPage() {
  if (!isPreview) notFound();
  const saints = await getSaints();
  const [lotuses] = flowersFor(saints.flatMap(({ slug, sit, shortName }) => (sit ? [{ slug, sit, name: shortName }] : [])).slice(0, 6));
  const hard = await pickSaints(HARD);
  const wall = [...hard, ...saints.filter(({ slug }) => !HARD.includes(slug)).slice(0, 12)];
  const baba = hard[0];
  const blank: Saint = { ...saints[4], slug: "blank", portrait: undefined };
  const [stories, collections, essays, places, traditions] = await Promise.all([getStories(), getCollections(), getEssays(), getPlaces(), getTraditions()]);
  const [printed, unprinted] = [places.filter(({ picture }) => picture), places.filter(({ picture }) => !picture)];
  const film = stories.find((story) => story.film);
  const life = await getSaint("sri-shirdi-sai-baba");
  const many = await getSaint("sri-chaitanya-mahaprabhu");
  const illustrated = await getEssay("disciples-of-mahavatar-babaji");
  const lilies = await getLilies();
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
          <Action href="/design" arrow="right">All saints</Action><Action href="/design" arrow="left">Back</Action><Action href="#covers" arrow="down">Read his life</Action><Action href="/design" icon="flower" tone="accent">Sit with me</Action><Action href="https://hindusaints.org">Another website</Action><Action disabled arrow="right">Not now</Action>
        </Row>
        <Row><Save item={{ href: "/design", title: "Design system", kind: "Page" }} /><Save bare item={{ href: "/design#bare", title: "Bare", kind: "Page" }} /><IconButton icon="arrow-left" label="Back" /><IconButton icon="arrow-right" label="On" ring /><IconButton icon="close" label="Close" ring disabled /><SunButton><span>Encounter <em>a saint</em></span></SunButton></Row>
        {/* What every page of a saint, a text, a place, a tradition and a pilgrimage offers, with words and without */}
        <PageTools href="/saints/sri-shirdi-sai-baba" />
        <PageTools bare href="/saints/sri-shirdi-sai-baba"><Action href="#text" arrow="down" tone="accent">Read his life</Action><Action href="/design" icon="flower" tone="accent">Sit with me</Action></PageTools>
        <Row><Choices label="Shown" chosen="/design" options={[{ label: "All", value: "/design" }, { label: "Read", value: "/stories" }, { label: "Watch", value: "/journal" }]} /></Row>
        <Row><Button>Decline</Button><Button>Allow</Button><Button aria-pressed>The answer that was given</Button><Button filled>Share</Button><Button filled aria-disabled>Sharing…</Button></Row>
        <div className={styles.narrow}><SearchField label="Search saints" name="q" /></div>
        <SearchField label="Search everything" name="q" large />
        <Row><OnALeaf saints={wall} /></Row>
        <Row>{ICONS.map((name) => <span key={name} className={styles.icon} title={name}><Icon name={name} /></span>)}</Row>
      </Band>

      <Band width="reading">
        <SectionHead title="Something to *write*"><OnASheet><div className={styles.sheet}><h2 className="type-title" tabIndex={-1}>A sheet <em className="accent">beside</em> the page</h2><p className="type-body">The page stays in sight, and can still be scrolled.</p></div></OnASheet></SectionHead>
        <div className={styles.form}>
          <Picks question="One of a few" name="pick" first="b" options={[{ value: "a", label: "Another" }, { value: "b", label: "The one that is picked" }, { value: "c", label: "A third" }]} />
          <LongField label="More than a few words" name="long" lines={3} placeholder="An example of what may stand here" />
          <Field label="One line" optional name="line" defaultValue="Something that is not a link" problem="One sentence says what went wrong, and what helps." />
          <Tick name="tick">A yes that the form cannot do without</Tick>
          <Problem role="alert">When all of it went wrong, the sentence stands above the button.</Problem>
        </div>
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

      <Band>
        <SectionHead title="Every *poster*" />
        <ul className="wall-posters">{[...stories, ...collections].map((reading) => <li key={reading.href}><Poster reading={reading} /></li>)}</ul>
      </Band>

      <Band width="full" label="Decks"><Decks everybody={await getFan()} saints={wall} /></Band>

      <Band>
        <SectionHead title="Something to *choose*" />
        <Choosing places={printed.slice(0, 8).flatMap(({ slug, name, href, region, summary, picture }) => (picture ? [{ slug, name, href, region, summary, picture }] : []))} />
      </Band>

      <Band>
        <SectionHead title="Places on a *map*" />
        <OnTheMap places={mapped(places.filter(({ slug }) => MAPPED.includes(slug)))} lives={saints.map((saint) => ({ ...lifeOf(saint), name: saint.shortName }))} />
      </Band>

      <Band>
        <SectionHead title="Faces and *lines*" />
        <Row>{wall.slice(0, 6).map((saint) => <Medallion key={saint.slug} name={saint.name} portrait={saint.portrait} />)}<Medallion name={blank.name} ground="teal" /><Medallion name={baba.name} portrait={baba.portrait} size="var(--size-sun)" printed /></Row>
        <Row>{[...wall.slice(0, 11), blank].map((saint) => <span key={saint.slug} className={styles.stamp}><Face name={saint.name} portrait={saint.portrait} /></span>)}</Row>
      </Band>

      <Band>
        <SectionHead title="The large *sun*" />
        <div className={styles.sun}><LargeSun><p className="type-title"><Lean>May every story become a *doorway.*</Lean></p></LargeSun></div>
      </Band>

      <Band>
        <SectionHead title="On the *water*" />
        <div className={styles.water} data-ground="celadon">
          <Ripples />
          <Lights of={floatingLights(16)} />
          {lotuses.map((flower) => <PageLink key={flower.slug} href={flower.sit} aria-label={`Sit with ${flower.name}`}><Lotus flower={flower} lilies={lilies} /></PageLink>)}
        </div>
      </Band>

      <Part title="Walls in the *middle*"><People saints={wall.slice(5, 11)} /></Part>
      <Part title="One or two are *introduced*"><People saints={hard.slice(4, 6)} /></Part>
      <Part title="Places and *traditions*"><PrintWall of={[...printed.slice(5, 8), unprinted[0]]} /></Part>
      <Part title="Stories and *essays*"><PosterWall of={[...stories.slice(0, 1), ...essays.slice(0, 2), ...collections.slice(0, 1)]} /></Part>
      {life && <Part title={kindsOf(life.told)}><Told of={life.told} /></Part>}
      <LineShelf title="A shelf of *lines*" lines={await getLines([baba, stories[0], essays[0], printed[0], traditions[0], collections[0]])} />
      <Around of={stories.find(({ echoes, collections: weeks }) => echoes.length && weeks.length) ?? stories[0]} />
      <LineShelf title="An empty shelf is not there" lines={[]} />
      <Band><SectionHead title="Without a *picture*" /><Names of={traditions.filter(({ picture }) => !picture).slice(0, 6)} /></Band>

      <Band><Rail title="A *rail*">{stories.slice(0, 7).map((story) => <div key={story.slug} className={styles.onRail}><Poster reading={story} /></div>)}</Rail></Band>
      {many && <Band><Gallery title="A *gallery*" name={many.name} pictures={many.gallery} /></Band>}
      {illustrated && <Band><Slides title="The *pages* of a post" slides={illustrated.slides} /></Band>}

      <Band>
        <SectionHead title="Doors and *films*" />
        <div className={styles.doors}>
          <Arch title="A door with a *scene*" href="/experiences/twelve-forests" action="Follow the Yamuna"><Doorway to="twelve-forests" /></Arch>
          <Arch title="A door with a *print*" href="/experiences/constellation" action="Follow the connections"><Picture of={await getArt("/art/scenes/arch-constellation-2.webp")} sizes="(width < 720px) 36vw, 20vw" fill decorative /></Arch>
          {film && <div><Film film={film.film!} title={film.title} /></div>}
        </div>
      </Band>

      <Band>
        <SectionHead title="From *Instagram*" />
        {life?.posts.slice(0, 1).map((post) => <Post key={post.id} post={post} />)}
      </Band>

      <Band>
        <SectionHead title="What a *link* shows"><Action href="/design/cards" arrow="right">All banners</Action></SectionHead>
        <Picture of={await getArt("/art/cards/home.webp")} sizes="(width < 1080px) 100vw, 60rem" decorative />
      </Band>

      {/* The way into an experience: a room with its painting and quiet links below it, then the four hours of the day */}
      {life?.doors && <Band width="full" label="A room to enter"><Doors of={life.doors} /></Band>}
      {HOURS.map((hour) => <Band key={hour} width="full" label="A landscape to enter"><Entrance of={entranceTo(hour)!} /></Band>)}

      <Band width="full" label="A landscape">
        <Scene ground="paper" picture={await getArt("/art/scenes/river.webp")}>
          <p className="type-hero"><Lean>Words in a *landscape*</Lean></p>
          <Action href="/saints" arrow="right">Meet the saints</Action>
        </Scene>
      </Band>

      {/* With its print, with a map instead, and with neither */}
      {places.filter(({ slug }) => ["arunachala", "akkalkot", "admapur"].includes(slug)).map(({ slug, name, region, ground, picture, summary, ...place }) => (
        <PrintOpening key={slug} slug={slug} href={`/places/${slug}`} title={name} ground={ground} picture={picture} instead={spotOfPlace(place) && <PlaceMap slug={slug} spot={spotOfPlace(place)} others={[]} />} among={{ href: "/map", words: "Map" }} over={region} lead={summary} />
      ))}

      {[baba, hard[2], blank].map((saint) => (
        <Hero
          key={saint.slug}
          href={saint === blank ? baba.href! : saint.href!}
          title={leaningName(saint.name)}
          ground={saint.ground}
          picture={saint.portrait && <Crop of={saint.portrait} framing="opening" sizes="(width < 720px) 100vw, 50vw" print={saint.portrait} />}
          over={<LifeDates born={saint.born?.text} samadhi={saint.samadhi?.text} />}
          lead={saint.summary && firstWords(saint.summary)}
          facts={[{ label: "Place", value: saint.places[0]?.name }, { label: "Tradition", value: saint.traditions[0]?.name }].filter((fact) => fact.value)}
        >
          <Action href="#text" arrow="down" tone="accent">Read his life</Action><Action href="/design" icon="flower" tone="accent">Sit with me</Action><Save bare item={{ href: `/design#${saint.slug}`, title: saint.name, kind: "Saint" }} />
        </Hero>
      ))}

      <Band width="reading" id="text">
        <Passages page={{ href: "/design", title: "Design system", kind: "Page" }}>
          <Prose initial text={{ markdown: SAMPLE, saints: Object.fromEntries(hard.map((saint) => [saint.slug, saint])) }} />
        </Passages>
        <PullQuote words={{ text: "What is new in the world? *Nothing.*\nWhat is old in the world? *Nothing.*", source: { title: "A source is always named" } }} by="Attributed to Shirdi Sai Baba" />
        <Notes notes={["Another source gives 1854.", "One account says that it was *evening*."]} />
        <Sources sources={(stories.find(({ sources }) => sources.length)?.sources ?? []).slice(0, 1)} />
      </Band>
      <Band>
        <Outlined chapters={[{ id: "text", title: "Every kind of text" }, { id: "sources", title: "Sources" }]} title="In this biography">
          <Sources sources={life?.sources ?? []} level={3} />
        </Outlined>
      </Band>

      <Band ground="sand" width="reading"><PullQuote words={{ text: "The same words on another ground", source: { title: "Source" } }} /></Band>
      <Band ground="night"><Empty title="Nothing *here* yet"><p>One sentence says why.</p><Action href="/saints" arrow="right" tone="accent">Meet the saints</Action></Empty></Band>
    </>
  );
}

/** The last of them has no portraits of its own on the map. They come when somebody points at it. */
function mapped(places: Place[]): SaintsPlace[] {
  const drawn = places.flatMap((place) => {
    const spot = spotOfPlace(place);
    return spot ? [{ ...place, spot }] : [];
  });
  const beside = placePictures(drawn.slice(0, -1).map(({ spot }) => spot), { size: BUNDLE, room: INDIA });
  return drawn.map(({ slug, spot, picture, saints, ...place }, index) => ({ slug, name: nameOfPlace(place).title, spot, at: beside[index], faces: saints.slice(0, 3), print: picture, note: saints.length ? `${saints.length} ${saints.length === 1 ? "saint" : "saints"}` : undefined }));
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
