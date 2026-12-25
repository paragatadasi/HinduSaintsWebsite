"use client";

import { createContext, useContext, useEffect, useMemo, useRef, type MouseEvent, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Action } from "@/components/actions/action";
import { IconButton } from "@/components/actions/icon-button";
import { useNamedDeck, type DeckState } from "@/components/movement/use-deck";
import { Way } from "@/components/movement/way";
import { vars } from "@/lib/design/vars";
import { pauseAt, useJourney } from "@/lib/journey";
import type { Picture } from "@/lib/library/schema";
import styles from "./walk.module.css";

/** What the way has to know about a stop. The Return has no number. */
type WalkStop = { slug: string; number?: number; title: string; place?: string; picture: Picture };

type State = {
  pilgrimage: string;
  stops: WalkStop[];
  /** Where somebody is. Turning it to another stop also brings the page there. */
  deck: DeckState;
  /** Where the reading begins, with the ribbon right below the header. */
  start: RefObject<HTMLDivElement | null>;
};

const WalkContext = createContext<State | undefined>(undefined);
const useWalk = () => useContext(WalkContext)!;

/**
 * Knows where somebody is on a pilgrimage. Whatever lies inside can lead to a stop with a plain link (#pali): a halo in
 * the picture, a name in a text, the way back to the first one. The stop stands in the address and in My Journey.
 */
export function Walk({ pilgrimage, stops, children }: Pick<State, "pilgrimage" | "stops"> & { children: ReactNode }) {
  const deck = useNamedDeck(stops.map(({ slug }) => slug));
  const start = useRef<HTMLDivElement>(null);
  const walked = useRef(false);
  const { index } = deck;

  // Whoever only opened the introduction has not begun yet.
  useEffect(() => {
    if (index > 0 || walked.current) pauseAt(pilgrimage, stops[index].slug);
  }, [index, pilgrimage, stops]);

  const state = useMemo(() => {
    const turnTo = (stop: number) => {
      walked.current = true;
      deck.turnTo(stop);
      // From the introduction the page walks down. Between two stops there is no way to see, only a new beginning.
      const mark = start.current!;
      const deep = mark.getBoundingClientRect().top < mark.nextElementSibling!.getBoundingClientRect().top;
      mark.scrollIntoView({ behavior: deep || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    };
    return { pilgrimage, stops, start, deck: { ...deck, turnTo } };
  }, [pilgrimage, stops, deck]);

  const follow = (event: MouseEvent<HTMLElement>) => {
    const link = (event.target as Element).closest("a");
    const stop = link?.pathname === location.pathname ? stops.findIndex(({ slug }) => link.hash === `#${slug}`) : -1;
    if (stop < 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    const page = event.currentTarget;
    flushSync(() => state.deck.turnTo(stop));
    // The link may be gone now, or far above. Reading goes on at the stop.
    page.querySelector<HTMLElement>('[data-at="here"] h2')?.focus({ preventScroll: true });
  };

  return <WalkContext value={state}><div onClickCapture={follow}>{children}</div></WalkContext>;
}

/** Offers somebody who comes back the stop they left. Nobody else sees it, and it takes no room, so nothing below it moves. */
export function GoOn() {
  const { pilgrimage, stops } = useWalk();
  const left = useJourney().paused[pilgrimage];
  const stop = stops.slice(1).find(({ slug, number }) => slug === left && number);
  return stop && <div className={styles.goOn}><Action href={`#${stop.slug}`} arrow="down" tone="accent">Go on from {stop.place ?? stop.title}</Action></div>;
}

/** The way with its stops. It stays below the header while people read. */
export function WayRibbon({ title }: { title: string }) {
  const { stops, deck, start } = useWalk();
  const { index, turnTo } = deck;
  const { number, title: name } = stops[index];
  return (
    <>
      <div ref={start} className={styles.start}>{stops.map(({ slug }) => <span key={slug} id={slug} />)}</div>
      <section className={styles.ribbon} aria-label={title} data-ground="forest" data-ribbon>
        <div className={`page-wide ${styles.way}`}>
          <p className={`type-action ${styles.name}`}>{title}</p>
          <p className="type-action accent" aria-live="polite"><em>{number ? `${number} / ${stops.length - 1} · ${name}` : name}</em></p>
          <IconButton icon="arrow-left" label="Previous stop" disabled={index === 0} onClick={() => turnTo(index - 1)} />
          <Way
            label={`The way of ${title}`}
            deck={deck}
            stops={stops.map((stop) => ({ key: stop.slug, name: stop.title, sign: stop.number ? String(stop.number) : "Return", picture: stop.picture }))}
          />
          <IconButton icon="arrow-right" label="Next stop" disabled={index === stops.length - 1} onClick={() => turnTo(index + 1)} />
        </div>
      </section>
    </>
  );
}

type StopsProps = {
  ground: string;
  /** Height of the tallest picture divided by its width. So all stops are equally high, and nothing below them jumps. */
  tallest: number;
  /** One element for each stop, made on the server. */
  children: ReactNode[];
};

/** The reading: one stop at a time, always in the same place. */
export function Stops({ ground, tallest, children }: StopsProps) {
  const { stops, deck: { index } } = useWalk();
  return (
    <div className={styles.stops} data-ground={ground} style={vars({ "--tallest": tallest })}>
      {children.map((stop, place) => (
        // The next one is there already, unseen, so that its picture has come when somebody goes on.
        <article key={stops[place].slug} className={styles.stop} data-at={place === index ? "here" : place === index + 1 ? "next" : undefined}>{stop}</article>
      ))}
    </div>
  );
}
