"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { ChoicesLine } from "@/components/actions/choices-line";
import { Finder } from "@/components/actions/finder";
import { IconButton } from "@/components/actions/icon-button";
import { PageLink } from "@/components/actions/page-link";
import { Leaf } from "@/components/frame/leaf";
import { Icon } from "@/components/icon";
import { Night } from "@/components/landscape/marks";
import { useArrival } from "@/components/landscape/use-arrival";
import { useNamedDeck } from "@/components/movement/use-deck";
import { Medallion } from "@/components/pictures/medallion";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import { plain } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Circle, Picture as PictureRecord, Relation } from "@/lib/library/records";
import { COMPACT, WIDE, type Arranged, type Chart } from "./arrange";
import { enterSky } from "./arrival";
import { around, heartOf, stepsFrom, tiesOf } from "./network";
import type { Overview } from "./overview";
import { AllLives, HowToRead, OneLife, Panel, Ways, type Told } from "./panel";
import { WATER } from "./scene";
import { Sky } from "./sky";
import { Thread } from "./thread";
import styles from "./walk.module.css";
import { bondOf, KINDS } from "./words";

export type Person = Told & { names: string[] };

type Props = {
  /** On the line above the full constellation. A saint's own part of it stands on their page and has no such line. */
  title?: string;
  /** What the lives hang in (scene.ts). */
  night: PictureRecord;
  sea: PictureRecord[];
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
};

/** Where somebody stands: who is in the middle, in which circle, and whom they came from. */
type Stand = { name: string; circle?: string; before?: string };

/** Stands in the address while nobody is in the middle, and for the choice of no circle. */
const ALL = "all";
/** Milliseconds until somebody has come into the middle. The second of two quick clicks still belongs to the first. */
const ARRIVED = 600;
/** As everything else in the sky does (styles/tokens.css). */
const GLIDE = { duration: 1040, easing: "cubic-bezier(0.274, 0.331, 0.158, 1)" };

/** Everything that can be chosen: a face, a circle, a name. Whoever is in the middle stands in the address. */
export function Walk({ title, night, sea, people, relations, circles, chart, start, places, all, opening }: Props) {
  const hint = useId();
  const router = useRouter();
  const top = useRef<HTMLElement>(null);
  const skies = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  /** The last step: when it was, and how high the world was until then. */
  const last = useRef({ at: 0, height: 0 });
  const known = useMemo(() => new Map(people.map((person) => [person.slug, person])), [people]);
  const slugs = useMemo(() => [...(all ? [ALL] : []), ...known.keys()], [all, known]);
  const [past, setPast] = useState<Stand[]>([]);
  const [here, setHere] = useState<Omit<Stand, "name">>({});
  const [leaf, setLeaf] = useState<"names" | "key">();

  // An address can say whom somebody came from, and in which circle they are. What connects the two is then told at once.
  const circleOf = (name: string) => circles.find(({ slug, saints }) => slug === here.circle && saints.includes(name));
  const deck = useNamedDeck(slugs, start ? slugs.indexOf(start) : 0, {
    beside: (name) => [here.before, circleOf(name)?.slug].filter(Boolean).join(":"),
    onAsked: (asked = "") => {
      const words = asked.split(":");
      setHere({ before: words.find((slug) => known.has(slug)), circle: words.find((slug) => circles.some((one) => one.slug === slug)) });
    }
  });
  const name = slugs[deck.index];
  const [middle, circle] = [name === ALL ? undefined : name, circleOf(name)];
  const before = middle && here.before !== middle ? here.before : undefined;
  const now: Stand = { name, before, circle: circle?.slug };

  const ties = useMemo(() => tiesOf(relations), [relations]);
  const scene = useScene({ middle, before, ties, chart, circle: circle?.saints, known });
  const arranged = middle === start && !circle && !before ? places : undefined;
  const isWide = useIsWide();

  /** Somebody always sees who comes into the middle, and how: where that part of the sky is out of sight, the page stands there at once. */
  const stand = ({ name: to, ...rest }: Stand) => {
    last.current = { at: performance.now(), height: world.current!.offsetHeight };
    setHere(rest);
    deck.turnTo(slugs.indexOf(to));
    const { top: edge, height } = skies.current!.getBoundingClientRect();
    const heart = edge + height / 2;
    if (heart < innerHeight / 4 || heart > innerHeight) top.current!.scrollIntoView();
  };
  const go = (to: Stand) => {
    setPast([...past, now]);
    stand(to);
  };
  const walk = (to: string) => {
    if (to === middle) panel.current!.scrollIntoView({ block: "nearest", behavior: calmly() });
    // Only within a circle does it stay one.
    else go({ name: to, before: middle, circle: circle?.saints.includes(to) ? circle.slug : undefined });
  };
  /** Whoever is in the middle already was chosen once more, so somebody wants to know more about them: their page opens. */
  const meet = ({ slug, href }: Person) => {
    if (performance.now() - last.current.at < ARRIVED) return;
    if (href) router.push(href, { transitionTypes: [slug] });
    else walk(slug);
  };
  const back = () => {
    setPast(past.slice(0, -1));
    stand(past.at(-1)!);
    readAloud();
  };
  /** Back to whom somebody came from. An address can name somebody who was never seen here. */
  const toBefore = () => {
    if (past.at(-1)?.name === before) return back();
    stand({ name: before!, circle: circle?.slug });
    readAloud();
  };
  /** Somebody on the way comes into the middle, and what connects them with the stop before is told in full. */
  const stop = (slug: string, from: string) => {
    go({ name: slug, before: from, circle: circle?.saints.includes(slug) ? circle.slug : undefined });
    readAloud();
  };
  const begin = () => {
    setPast([]);
    stand({ name: start ?? ALL });
  };
  const enter = (next?: Circle) => {
    if (next?.slug === circle?.slug && (next || middle === start)) return;
    // On a saint's page it is one of their own circles, so they stay in its middle.
    const heart = next && (title ? heartOf(next, relations) : next.saints.includes(middle!) ? middle! : start!);
    go({ name: heart ?? start ?? ALL, circle: next?.slug });
  };
  /** Somebody who is not beside the middle already, and was not met on this walk. */
  const surprise = () => {
    const near = middle ? stepsFrom(ties, middle) : new Map<string, number>();
    const others = [...known.keys()].filter((slug) => slug !== middle);
    const far = others.filter((slug) => (near.get(slug) ?? 2) > 1 && !past.some((one) => one.name === slug));
    walk((far.length ? far : others)[Math.floor(Math.random() * (far.length || others.length))]);
  };
  /** What was touched is gone or far away now, so reading and the keyboard go on with the words about whoever was chosen. */
  const readAloud = () => panel.current!.focus({ preventScroll: true });
  const show = (slug: string) => {
    walk(slug);
    readAloud();
  };

  // The sea lies at the foot of the world. Where the words about somebody need more room than those before, it glides there, and its light with it.
  useLayoutEffect(() => {
    const { height } = last.current, by = height && height - world.current!.offsetHeight;
    last.current.height = 0;
    if (!by || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const water of world.current!.querySelectorAll("[data-water]")) water.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], GLIDE);
  }, [scene]);

  // Whoever comes from the print on Home, or through the door on Experiences, walks into this night.
  useArrival(title && "constellation", top, enterSky);

  const person = middle ? known.get(middle) : undefined;
  const home = title ? undefined : known.get(start!);
  const heartIn = (one: Circle) => known.get(heartOf(one, relations))!;
  const sky = {
    scene,
    people: known,
    relations,
    circles,
    hint,
    home: home?.slug,
    onwards: person?.href && (person === home ? "Read the life" : `Meet ${person.label}`),
    onChoose: (slug: string) => (slug === middle ? meet(person!) : middle ? walk(slug) : enter(circles.find(({ heart }) => heart === slug)))
  };
  const ways = { onBack: past.length ? back : undefined, onKey: () => setLeaf("key"), onSurprise: surprise };
  return (
    <section ref={top} className={clsx(styles.lives, home && styles.own)}>
      {title ? (
        <div className={styles.bar} data-bar>
          <h1 className="type-heading"><span className={styles.title} style={vars({ "--letters": plain(title).length })}><Lean>{title}</Lean></span></h1>
          <div className={styles.tools}>
            <div className={styles.ways}><Ways {...ways} /></div>
            <div className={styles.finder}><Finder tucked label="Find a face" items={people.map(({ slug, label, names, portrait, ground }) => ({ key: slug, title: label, names, picture: <Medallion portrait={portrait} name={label} ground={ground} size="2.4em" /> }))} onChoose={show} /></div>
            <IconButton icon="again" label="Begin again" onClick={begin} />
          </div>
        </div>
      ) : <h2 className="unseen">The connections of {home!.label}</h2>}
      <div ref={world} className={styles.world} data-ground="indigo" data-world style={vars({ "--rows": (circles.length ? 1 : 0) + (home ? 1 : 0), "--wide-type": WIDE.type })}>
        <div className={styles.view} data-view>
          <div className={styles.night}><Night of={night} first={!home} /></div>
          {sea.map((layer, index) => <div key={layer.src} className={styles.sea} data-water={index ? "near" : "far"}><Picture of={layer} sizes={WATER} first={!home} decorative /></div>)}
          {circles.length > 0 && (
            <div className={styles.circles} data-late>
              <ChoicesLine
                label="Which lives to show"
                options={[{ label: home?.label ?? "All lives", value: ALL }, ...circles.map(({ slug, title: label }) => ({ label, value: slug }))]}
                chosen={circle?.slug ?? (middle === start ? ALL : "")}
                onChoose={(slug) => enter(circles.find((one) => one.slug === slug))}
              />
            </div>
          )}
          <div ref={skies}>
            {isWide !== true && <Sky className={styles.compact} shape={COMPACT} arranged={arranged?.compact} all={all?.compact} {...sky} />}
            {isWide !== false && <Sky className={styles.wide} shape={WIDE} arranged={arranged?.wide} all={all?.wide} {...sky} />}
          </div>
          {home && <p className={`type-name ${styles.whole}`}><PageLink href="/experiences/constellation"><Icon name="sun" /><span>Explore the full constellation</span></PageLink></p>}
          <p id={hint} className={`type-small quiet ${styles.hint}`}>The arrow keys lead from face to face.</p>
        </div>
        <div ref={panel} tabIndex={-1} className={styles.panel} data-late>
          <Panel bar={Boolean(title)} {...ways}>
            {person ? (
              <OneLife
                person={person}
                home={person === home}
                before={before ? known.get(before) : undefined}
                circle={circle}
                opening={middle === start && !before ? opening : person.about}
                ties={ties}
                known={known}
                onBefore={toBefore}
                onStop={stop}
                homeward={home && person !== home && before !== start ? { name: home.label, onGo: begin } : undefined}
                onChoose={show}
                onList={() => setLeaf("names")}
              />
            ) : <AllLives lives={people.length} threads={relations.length} circles={circles.length} onList={() => setLeaf("names")} />}
          </Panel>
        </div>
      </div>
      <Leaf title={leaf === "key" ? "How to read *the web*" : person ? `Around *${person.label}*` : "All *circles*"} open={Boolean(leaf)} onClose={() => setLeaf(undefined)}>
        {leaf === "key" ? <HowToRead circles={circles.length > 0} stars={Boolean(all)} /> : (
          <ul className={styles.names}>
            {person
              ? around(ties, person.slug, Object.keys(KINDS)).map(([slug, relation]) => <Name key={slug} of={known.get(slug)!} onChoose={() => show(slug)}><Thread kind={relation.kind} />{bondOf(relation, slug)}</Name>)
              : circles.map((one) => <Name key={one.slug} of={heartIn(one)} title={one.title} onChoose={() => { enter(one); readAloud(); }}>{heartIn(one).label} and {one.saints.length - 1} more</Name>)}
          </ul>
        )}
      </Leaf>
    </section>
  );
}

/** A face with a name on a list, and what belongs to it. It leads back into the sky, so the list is put away first. */
function Name({ of: { portrait, label, ground }, title = label, onChoose, children }: { of: Person; title?: string; onChoose: () => void; children: ReactNode }) {
  return (
    <li>
      <button
        type="button"
        className={styles.name}
        onClick={({ currentTarget }) => {
          currentTarget.closest("dialog")?.close();
          onChoose();
        }}
      >
        <Medallion portrait={portrait} name={label} ground={ground} />
        <span className={styles.words}>
          <strong className="type-name">{title}</strong>
          <span className={`type-small quiet ${styles.bond}`}>{children}</span>
        </span>
      </button>
    </li>
  );
}

type SceneProps = Pick<ComponentProps<typeof Sky>["scene"], "middle" | "before" | "ties" | "chart" | "circle"> & { known: Map<string, Person> };

/** What the sky shows. It stays the same object for as long as nobody goes anywhere, because the sky moves when it changes. */
function useScene({ middle, before, ties, chart, circle, known }: SceneProps) {
  return useMemo(() => ({ middle, before, ties, chart, circle, nameOf: (slug: string) => known.get(slug)!.label }), [middle, before, ties, chart, circle, known]);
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
