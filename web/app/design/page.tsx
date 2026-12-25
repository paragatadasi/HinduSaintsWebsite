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
import { Hero } from "@/components/frame/hero";
import { Icon, type IconName } from "@/components/icon";
import { Cover } from "@/components/pictures/cover";
import { Crop } from "@/components/pictures/crop";
import { Entry } from "@/components/pictures/entry";
import { Medallion } from "@/components/pictures/medallion";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { PullQuote } from "@/components/reading/pull-quote";
import { Sources } from "@/components/reading/sources";
import { Empty } from "@/components/states/empty";
import { LifeDates } from "@/components/type/life-dates";
import { PageOpening } from "@/components/type/page-opening";
import { SectionHead } from "@/components/type/section-head";
import { leaningName } from "@/lib/design/names";
import { getSaints, pickSaints, type Saint } from "@/lib/library";
import { isPreview } from "@/lib/stage";
import { Decks } from "./decks";
import styles from "./design.module.css";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const VOICES = {
  display: "Step into the world", hero: "Words beside a large picture", title: "The name of a section", chapter: "Under the neem tree", heading: "The name of a print",
  name: "A name in a list", lead: "The sentence below a title says what waits here.", reading: "Anything longer than a paragraph is set in this size, in lines of about seventy letters.",
  body: "Descriptions and captions.", action: "What can be touched", small: "15 October 1918", caps: "Story · Shirdi"
};
const GROUNDS = ["paper", "parchment", "sand", "oxblood", "ochre", "teal", "forest", "night"];
const ICONS: IconName[] = ["arrow-left", "arrow-right", "arrow-down", "arrow-out", "search", "bookmark", "bookmark-filled", "play", "close", "again", "plus", "life", "connections", "places", "stories", "experiences", "lotus"];

/** Covers that are hard to set: the longest name, the shortest, no face found, no portrait at all. */
const HARD = ["sri-shirdi-sai-baba", "sri-yogiji-maharajbaps-4th-guru-after-swaminarayn", "sri-sri-108-parampujya-mahant-sri-lakshman-dasji-maharaj", "sri-bhakta-ramadasu", "sri-anandamayi-ma", "sri-ramana-maharishi"];

/** Every component in its states, with real records. Only on the preview stage. */
export default async function DesignPage() {
  if (!isPreview) notFound();
  const saints = await getSaints();
  const hard = await pickSaints(HARD);
  const wall = [...hard, ...saints.filter(({ slug }) => !HARD.includes(slug)).slice(0, 12)];
  const baba = hard[0];
  const blank: Saint = { ...saints[4], slug: "blank", portrait: undefined };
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
        <SectionHead title="Eight *grounds*" />
        <div className={styles.grounds}>
          {GROUNDS.map((ground) => (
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

      <Band width="wide" id="covers">
        <SectionHead title="A wall of *covers*" />
        <div className="wall">{[...wall.slice(0, 6), blank, ...wall.slice(6)].map((saint) => <Cover key={saint.slug} saint={saint} />)}</div>
      </Band>

      <Band width="full" label="Decks"><Decks saints={wall} /></Band>

      <Band>
        <SectionHead title="Faces and *lines*" />
        <Row>{wall.slice(0, 6).map((saint) => <Medallion key={saint.slug} name={saint.name} portrait={saint.portrait} />)}<Medallion name={blank.name} ground="teal" /><Medallion name={baba.name} portrait={baba.portrait} size="var(--size-sun)" printed /></Row>
        <div className="row">{wall.slice(0, 3).map((saint) => <Entry key={saint.slug} title={leaningName(saint.name)} over="Saint" href="/design" ground={saint.ground} portrait={saint.portrait} />)}</div>
      </Band>

      {[baba, hard[2], blank].map((saint) => (
        <Hero
          key={saint.slug}
          title={leaningName(saint.name)}
          ground={saint.ground}
          picture={saint.portrait && <Crop of={saint.portrait} framing="opening" sizes="(width < 720px) 100vw, 50vw" print={saint.portrait} />}
          over={<LifeDates born={saint.born?.text} samadhi={saint.samadhi?.text} dates={saint.dates} />}
          lead={saint.summary?.slice(0, 180)}
          facts={[{ label: "Place", value: saint.places[0]?.name }, { label: "Tradition", value: saint.traditions[0]?.name }].filter((fact) => fact.value)}
        >
          <Action href="#text" arrow="down">Read his life</Action><Action href="/design">Sit with me</Action><Save bare item={{ href: `/design#${saint.slug}`, title: saint.name, kind: "Saint" }} />
        </Hero>
      ))}

      <Band width="reading" id="text">
        <Passages page={{ href: "/design", title: "Design system", kind: "Page" }}>
          <Prose initial text={{ markdown: SAMPLE, saints: Object.fromEntries(hard.map((saint) => [saint.slug, saint])) }} />
        </Passages>
        <PullQuote words={{ text: "What is new in the world? *Nothing.*\nWhat is old in the world? *Nothing.*", source: { title: "A source is always named" } }} by="Shirdi Sai Baba" />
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

One night the boy left the ashram and reached the small village of [Shirdi](/places/shirdi). For some time he lived there, meditating motionless under a tree.

![Sri Shirdi Sai Baba](saint:sri-shirdi-sai-baba)

> Trust in the Guru fully. That is the only sadhana.
>
> Said to a devotee

A list keeps its numbers:

1. Absence of egoism
2. Absence of jealousy
3. Untiring service

### A smaller step

- One thing
- And **another** thing in *italics*`;
