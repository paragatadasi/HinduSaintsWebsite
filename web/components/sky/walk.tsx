"use client";

import clsx from "clsx";
import { useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChoicesLine } from "@/components/actions/choices-line";
import { Finder } from "@/components/actions/finder";
import { IconButton } from "@/components/actions/icon-button";
import { Band } from "@/components/frame/band";
import { useNamedDeck } from "@/components/movement/use-deck";
import { Medallion } from "@/components/pictures/medallion";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import { SectionHead } from "@/components/type/section-head";
import { plain } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Circle, Picture as PictureRecord, Relation } from "@/lib/library/records";
import type { PageGround } from "@/lib/library/schema";
import { COMPACT, WIDE, type Arranged, type Chart } from "./arrange";
import { among, around, heartOf, stepsFrom, tiesOf } from "./network";
import type { Overview } from "./overview";
import { AllLives, OneLife, Panel, readingAll, readingOne, type Told } from "./panel";
import { Sky } from "./sky";
import { Thread } from "./thread";
import styles from "./walk.module.css";
import { bondOf, KINDS } from "./words";

export type Person = Told & { names: string[] };

type Props = {
  title: string;
  world: { ground: PageGround; picture: PictureRecord; light: string };
  people: Person[];
  relations: Relation[];
  /** The circles that can be chosen here. */
  circles: Circle[];
  chart: Chart;
  /** Whoever stands in the middle first, and where everybody stands around them, on a phone and on everything wider. */
  start?: string;
  places?: { compact: Arranged; wide: Arranged };
  /** Without anybody in the middle: all lives at once. */
  all?: { compact: Overview; wide: Overview };
  /** What is read before anybody was chosen. */
  opening?: string;
  profile?: boolean;
};

/** Somebody went from one life to another. */
type Step = { from: string; to: string };

/** Stands in the address while nobody is in the middle. */
const ALL = "all";

/** Everything that can be chosen: a face, a circle, a name. Whoever is in the middle stands in the address. */
export function Walk({ title, world, people, relations, circles, chart, start, places, all, opening, profile }: Props) {
  const hint = useId();
  const top = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const known = useMemo(() => new Map(people.map((person) => [person.slug, person])), [people]);
  const slugs = useMemo(() => [...(all ? [ALL] : []), ...known.keys()], [all, known]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [entered, setEntered] = useState<string>();
  const last = steps.at(-1);
  // Whoever follows an address with one name in it did not come from anybody, and may be led out of a circle.
  const beforeIn = (name: string) => (last?.to === name ? last.from : undefined);
  const circleOf = (name: string) => circles.find(({ slug, saints }) => slug === entered && saints.includes(name));
  // An address can say whom somebody came from, and in which circle they are. What connects the two is then told at once.
  const deck = useNamedDeck(slugs, start ? slugs.indexOf(start) : 0, {
    beside: (name) => [beforeIn(name), circleOf(name)?.slug].filter(Boolean).join(":"),
    onAsked: (asked = "", to) => {
      const from = asked.split(":").find((slug) => known.has(slug));
      if (from && (last?.from !== from || last.to !== to)) setSteps([{ from, to }]);
      setEntered(asked.split(":").find((slug) => circles.some((other) => other.slug === slug)));
    }
  });
  const name = slugs[deck.index];
  const [middle, circle, before] = [name === ALL ? undefined : name, circleOf(name), beforeIn(name)];

  const allTies = useMemo(() => tiesOf(relations), [relations]);
  const ties = useMemo(() => (circle ? tiesOf(among(relations, circle.saints)) : allTies), [relations, circle, allTies]);
  const scene = useMemo(() => ({ middle, before, ties, chart, circle: circle?.saints, nameOf: (slug: string) => known.get(slug)!.label }), [middle, before, ties, chart, circle, known]);
  const arranged = middle === start && !circle && !before ? places : undefined;
  const isWide = useIsWide();

  /** Somebody always sees who comes into the middle, and how: where that part of the sky is out of sight, the page stands there at once. */
  const turnTo = (slug = ALL) => {
    deck.turnTo(slugs.indexOf(slug));
    const { top: edge, height } = view.current!.getBoundingClientRect();
    const heart = edge + height / 2;
    if (heart < innerHeight / 4 || heart > innerHeight) top.current!.scrollIntoView();
  };
  const walk = (to: string) => {
    if (to === middle) {
      panel.current!.scrollIntoView({ block: "nearest", behavior: calmly() });
      return;
    }
    if (middle) setSteps([...steps, { from: middle, to }]);
    if (!circle?.saints.includes(to)) setEntered(undefined);
    turnTo(to);
  };
  const back = () => {
    setSteps(steps.slice(0, -1));
    turnTo(last!.from);
    readAloud();
  };
  const begin = () => {
    setSteps([]);
    setEntered(undefined);
    turnTo(start);
  };
  const enter = (next?: Circle) => {
    setSteps([]);
    setEntered(next?.slug);
    if (!next) return all && turnTo();
    // On a profile it is one of their own circles, so they stay in its middle.
    turnTo(profile ? (next.saints.includes(middle!) ? middle : start) : heartOf(next, relations));
  };
  /** Somebody who is not beside the middle already, and was not met on this walk. */
  const surprise = () => {
    const near = middle ? stepsFrom(allTies, middle) : new Map<string, number>();
    const others = slugs.filter((slug) => slug !== middle);
    const far = others.filter((slug) => (near.get(slug) ?? 2) > 1 && !steps.some(({ from }) => from === slug));
    walk((far.length ? far : others)[Math.floor(Math.random() * (far.length || others.length))]);
  };
  /** What was touched is gone or far away now, so reading and the keyboard go on with the words about whoever was chosen. */
  const readAloud = () => panel.current!.focus({ preventScroll: true });
  const show = (slug: string) => {
    walk(slug);
    readAloud();
  };

  const Title = profile ? "h2" : "h1";
  const person = middle ? known.get(middle) : undefined;
  const heartOfIt = (one: Circle) => known.get(one.heart!)!;
  const sky = { scene, people: known, relations, circles, hint, onChoose: (slug: string) => (middle ? walk(slug) : enter(circles.find(({ heart }) => heart === slug))) };
  return (
    <>
      <section ref={top} className={clsx(styles.lives, profile && styles.profile)} aria-label={profile ? "Connections" : undefined}>
        <div className={styles.bar}>
          <div>
            {profile && <p className="type-small accent"><em>{known.get(start!)!.label}</em></p>}
            <Title className="type-heading"><span className={styles.title} style={vars({ "--letters": plain(title).length })}><Lean>{title}</Lean></span></Title>
          </div>
          <p id={hint} className={`type-small quiet ${styles.hint}`}>The arrow keys lead from face to face.</p>
          <div className={styles.tools}>
            <div className={styles.finder}><Finder tucked label="Find a face" items={people.map(({ slug, label, names, portrait, ground }) => ({ key: slug, title: label, names, picture: <Medallion portrait={portrait} name={label} ground={ground} size="2.4em" /> }))} onChoose={show} /></div>
            <IconButton icon="again" label="Begin again" onClick={begin} />
          </div>
        </div>
        <div className={clsx("beside", styles.world, world.light)} data-ground={world.ground}>
          <div ref={view} className={styles.view}>
            <div className={styles.picture} data-picture><Picture of={world.picture} fill sizes="(width < 1080px) 100vw, 68vw" first={!profile} decorative /></div>
            {isWide !== true && <Sky className={styles.compact} shape={COMPACT} arranged={arranged?.compact} all={all?.compact} {...sky} />}
            {isWide !== false && <Sky className={styles.wide} shape={WIDE} arranged={arranged?.wide} all={all?.wide} {...sky} />}
          </div>
          {circles.length > 0 && (
            <div className={styles.circles}>
              <ChoicesLine label="Which lives to show" options={[{ label: "All lives", value: ALL }, ...circles.map(({ slug, title: label }) => ({ label, value: slug }))]} chosen={circle?.slug ?? (all && middle ? "" : ALL)} onChoose={(slug) => enter(circles.find((other) => other.slug === slug))} />
            </div>
          )}
          <div ref={panel} tabIndex={-1} className={styles.panel}>
            <Panel reading={person ? readingOne : readingAll} onSurprise={surprise}>
              {person ? (
                <OneLife
                  person={person}
                  home={profile && middle === start}
                  before={before ? known.get(before) : undefined}
                  circle={before ? undefined : circle}
                  opening={steps.length === 0 && middle === start ? opening : person.about}
                  ties={allTies}
                  known={known}
                  onBack={back}
                  onList={() => list.current!.scrollIntoView({ behavior: calmly() })}
                />
              ) : <AllLives lives={people.length} threads={relations.length} />}
            </Panel>
          </div>
        </div>
      </section>
      <div ref={list}>
        <Band>
          <SectionHead title={person ? `Around *${person.label}*` : "All *circles*"} />
          <ul className={styles.names}>
            {person
              ? around(allTies, person.slug, Object.keys(KINDS)).map(([slug, relation]) => <Name key={slug} of={known.get(slug)!} onChoose={() => show(slug)}><Thread kind={relation.kind} />{bondOf(relation, slug)}</Name>)
              : circles.map((one) => <Name key={one.slug} of={heartOfIt(one)} title={one.title} onChoose={() => { enter(one); readAloud(); }}>{heartOfIt(one).label} and {one.saints.length - 1} more</Name>)}
          </ul>
        </Band>
      </div>
    </>
  );
}

/** A face with a name in a list, and what belongs to it. It leads into the sky. */
function Name({ of: { portrait, label, ground }, title = label, onChoose, children }: { of: Person; title?: string; onChoose: () => void; children: ReactNode }) {
  return (
    <li>
      <button type="button" className={styles.name} onClick={onChoose}>
        <Medallion portrait={portrait} name={label} ground={ground} />
        <span className={styles.words}>
          <strong className="type-name">{title}</strong>
          <span className={`type-small quiet ${styles.bond}`}>{children}</span>
        </span>
      </button>
    </li>
  );
}

/** The server cannot know how wide the screen is, so it sends both skies. Then only the one that is seen stays. */
const useIsWide = () => useSyncExternalStore(watchScreen, () => matchMedia(WIDE_SCREEN).matches, () => undefined);
const WIDE_SCREEN = "(width >= 720px)";
function watchScreen(look: () => void) {
  const screen = matchMedia(WIDE_SCREEN);
  screen.addEventListener("change", look);
  return () => screen.removeEventListener("change", look);
}

const calmly = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
