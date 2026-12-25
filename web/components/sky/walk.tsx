"use client";

import clsx from "clsx";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Choices } from "@/components/actions/choices";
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
import { COMPACT, WIDE, type Arranged, type Chart, type Scene } from "./arrange";
import { among, around, heartOf, stepsFrom, tiesOf } from "./network";
import { Panel, type Told } from "./panel";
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
  circles: Circle[];
  chart: Chart;
  start: string;
  /** Where everybody stands in the first sky, on a phone and on everything wider. */
  places: { compact: Arranged; wide: Arranged };
  /** What is read before anybody was chosen. */
  opening?: string;
  profile?: boolean;
};

/** Somebody went from one life to another. */
type Step = { from: string; to: string };

/** Everything that can be chosen: a face, a circle, a name. Whoever is in the middle stands in the address. */
export function Walk({ title, world, people, relations, circles, chart, start, places, opening, profile }: Props) {
  const hint = useId();
  const top = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const known = useMemo(() => new Map(people.map((person) => [person.slug, person])), [people]);
  const slugs = useMemo(() => [...known.keys()], [known]);
  const [steps, setSteps] = useState<Step[]>([]);
  const last = steps.at(-1);
  // An address can say whom somebody came from. What connects the two is then told at once.
  const deck = useNamedDeck(slugs, slugs.indexOf(start), {
    beside: (name) => (last?.to === name ? last.from : undefined),
    onAsked: (from, to) => {
      if (from && known.has(from) && (last?.from !== from || last.to !== to)) setSteps([{ from, to }]);
    }
  });
  const middle = slugs[deck.index];

  const [entered, setEntered] = useState<string>();
  // An address can lead out of a circle.
  const circle = circles.find(({ slug, saints }) => slug === entered && saints.includes(middle));
  // Whoever follows an address with one name in it did not come from anybody.
  const before = last?.to === middle ? last.from : undefined;

  const allTies = useMemo(() => tiesOf(relations), [relations]);
  const drawn = useMemo(() => (circle ? among(relations, circle.saints) : relations), [relations, circle]);
  const ties = useMemo(() => tiesOf(drawn), [drawn]);
  const scene = useMemo((): Scene => ({ middle, before, ties, chart, circle: circle?.saints, nameOf: (slug) => known.get(slug)!.label }), [middle, before, ties, chart, circle, known]);
  const arranged = middle === start && !circle && !before ? places : undefined;
  const isWide = useIsWide();

  /** Somebody always sees who comes into the middle: where that part of the sky is out of sight, the page goes there. */
  const turnTo = (slug: string) => {
    deck.turnTo(slugs.indexOf(slug));
    const { top: edge, height } = view.current!.getBoundingClientRect();
    const heart = edge + height / 2;
    if (heart < innerHeight / 4 || heart > innerHeight) top.current!.scrollIntoView({ behavior: calmly() });
  };
  const walk = (to: string) => {
    if (to === middle) {
      panel.current!.scrollIntoView({ block: "nearest", behavior: calmly() });
      return;
    }
    setSteps([...steps, { from: middle, to }]);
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
  const enter = (slug: string) => {
    const next = circles.find((other) => other.slug === slug);
    setSteps([]);
    setEntered(next?.slug);
    if (next) turnTo(heartOf(next, relations));
  };
  /** Somebody who is not beside the middle already, and was not met on this walk. */
  const surprise = () => {
    const near = stepsFrom(allTies, middle);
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
  const person = known.get(middle)!;
  const near = around(allTies, middle, Object.keys(KINDS));
  return (
    <>
      <section ref={top} className={clsx(styles.lives, profile && styles.profile)} aria-label={profile ? "Connections" : undefined}>
        <div className={styles.bar}>
          <div>
            {profile && <p className="type-small accent"><em>{known.get(start)!.label}</em></p>}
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
            {isWide !== true && <Sky className={styles.compact} shape={COMPACT} arranged={arranged?.compact} scene={scene} people={known} relations={drawn} hint={hint} onChoose={walk} />}
            {isWide !== false && <Sky className={styles.wide} shape={WIDE} arranged={arranged?.wide} scene={scene} people={known} relations={drawn} hint={hint} onChoose={walk} />}
          </div>
          {circles.length > 0 && (
            <div className={styles.circles}>
              <Choices label="Which lives to show" options={[{ label: "All lives", value: "" }, ...circles.map(({ slug, title: label }) => ({ label, value: slug }))]} chosen={circle?.slug ?? ""} onChoose={enter} />
            </div>
          )}
          <div ref={panel} tabIndex={-1} className={styles.panel}>
            <Panel
              person={person}
              home={profile && middle === start}
              before={before ? known.get(before) : undefined}
              circle={before ? undefined : circle}
              opening={steps.length === 0 && middle === start ? opening : person.about}
              ties={allTies}
              known={known}
              onBack={back}
              onSurprise={surprise}
              onList={() => list.current!.scrollIntoView({ behavior: calmly() })}
            />
          </div>
        </div>
      </section>
      <div ref={list}>
        <Band>
          <SectionHead title={`Around *${person.label}*`} />
          <ul className={styles.names}>
            {near.map(([slug, relation]) => {
              const { label, portrait, ground } = known.get(slug)!;
              return (
                <li key={slug}>
                  <button type="button" className={styles.name} onClick={() => show(slug)}>
                    <Medallion portrait={portrait} name={label} ground={ground} />
                    <span className={styles.words}>
                      <strong className="type-name">{label}</strong>
                      <span className={`type-small quiet ${styles.bond}`}><Thread kind={relation.kind} />{bondOf(relation, slug)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Band>
      </div>
    </>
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
