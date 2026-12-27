"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SunButton } from "@/components/actions/sun-button";
import { Cover, type CoverSaint } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import { seeded } from "@/lib/design/chance";
import { shuffled } from "@/lib/design/fan";
import { useJourney } from "@/lib/journey";
import { Deck } from "./deck";
import { Counter, DeckControls } from "./deck-controls";
import styles from "./encounter.module.css";
import { around, offsetOf, type DeckState } from "./use-deck";

export type Person = CoverSaint & { slug: string; href: string };

type Props = {
  /** Everybody, from useFan(). */
  fan: Person[];
  deck: DeckState;
  /** The way to everybody, at the end of the line below. */
  children: ReactNode;
};

/** How many cards the sun leafs through, and how many milliseconds somebody sees who it is before the card opens. As in the museum. */
const WAYS = [7, 8, 9, 10, 11];
const LOOK = 180;
/** So many cards on both sides of the front are seen for longer than a moment. */
const NEAR = 3;

/**
 * Everybody in one fan, and the sun that leads to somebody nobody looked for. It leafs through the cards until one of them lies in
 * front, and opens it. Home and Saints begin with it.
 */
export function Encounter({ fan, deck, children }: Props) {
  const router = useRouter();
  const whole = useRef<HTMLDivElement>(null);
  const { met } = useJourney();
  /** How many cards further on somebody was found, for as long as the sun is on its way there. */
  const [way, setWay] = useState<number>();
  const { href, slug } = fan[deck.index];

  /** The turn of the fan, while there is one. */
  const turns = () => whole.current!.getAnimations({ subtree: true }).filter((one) => "transitionProperty" in one && one.transitionProperty === "--at");

  useEffect(() => {
    if (!way) return;
    let left = false;
    const open = async () => {
      await Promise.all(turns().map(({ finished }) => finished));
      await new Promise((seen) => { setTimeout(seen, LOOK); });
      if (!left) router.push(href as Route, { transitionTypes: [slug] });
    };
    // Whoever takes hold of the fan ends this turn. Nothing opens, also when they let go of the same card.
    open().catch(() => {
      if (!left) setWay(undefined);
    });
    // Also when somebody left another way: the page stays in memory, and the sun has to rise again.
    return () => {
      left = true;
      setWay(undefined);
    };
  }, [way, href, slug, router]);

  const encounter = () => {
    // Whoever presses the sun again does not want to wait.
    if (way) return turns().forEach((turn) => turn.finish());
    const personAt = (on: number) => fan[around(deck.at + on, fan.length)];
    const strangers = WAYS.filter((on) => !met.includes(personAt(on).slug));
    const ways = strangers.length ? strangers : WAYS;
    const on = ways[Math.floor(Math.random() * ways.length)];
    // The page comes while the fan is on its way, so it is there when the card lies in front.
    router.prefetch(personAt(on).href as Route, { kind: "full" });
    deck.turn(on);
    setWay(on);
  };

  return (
    <div ref={whole} className={styles.encounter}>
      <Deck
        shape="fan"
        label="Saints"
        deck={deck}
        leafing={way}
        cards={fan.map((saint, index) => {
          const near = Math.abs(offsetOf(index, deck.at, fan.length)) <= NEAR;
          return { key: saint.slug, name: saint.name, card: <Morph of="fan" slug={saint.slug}><Cover saint={saint} inDeck sizes={near ? "20rem" : "10rem"} first={index < 2 || index === fan.length - 1} soon={deck.at !== 0} /></Morph> };
        })}
      />
      <div className={`page type-action ${styles.foot}`}>
        <Counter deck={deck} />
        <DeckControls deck={deck} one="saint">
          <SunButton aria-busy={Boolean(way)} onClick={encounter}><span>Encounter <em>a saint</em></span></SunButton>
        </DeckControls>
        {children}
      </div>
    </div>
  );
}

/**
 * Everybody but those who greet in an order of chance. A page is built once for all visitors, so the order is drawn when somebody
 * arrives. It stays the same for the whole visit, on Home and on Saints.
 */
export function useFan(saints: Person[]) {
  const order = useSyncExternalStore(never, drawn, () => undefined);
  return useMemo(() => (order === undefined ? saints : shuffled(saints, seeded(order))), [saints, order]);
}

let order: number | undefined;
const drawn = () => (order ??= Math.floor(Math.random() * 2 ** 32));
const never = () => () => {};
