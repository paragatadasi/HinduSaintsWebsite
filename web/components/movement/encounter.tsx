"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SunButton } from "@/components/actions/sun-button";
import { Cover, type CoverSaint } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import { useJourney } from "@/lib/journey";
import { slugOf } from "@/lib/params";
import { Deck } from "./deck";
import { Counter, DeckControls } from "./deck-controls";
import styles from "./encounter.module.css";
import { useDeck, type DeckState } from "./use-deck";

type Props = {
  saints: Array<CoverSaint & { slug: string }>;
  /** The way to everybody, at the end of the line below. */
  children: ReactNode;
  /** For a page that has to know who is in front. Without it the fan has a deck of its own. */
  deck?: DeckState;
};

/** Long enough to see who came to the front, and short enough not to wait. */
const GLANCE = 680;

/**
 * A few saints in a fan, and the sun that leads to one nobody looked for. Whoever was met already is not met again, and
 * after the last one it leads to anybody in the library. Home and Saints open with it.
 */
export function Encounter({ saints, children, deck: shared }: Props) {
  const router = useRouter();
  const own = useDeck(saints.length);
  const deck = shared ?? own;
  const { met } = useJourney();
  const [towards, setTowards] = useState<Route>();

  useEffect(() => {
    if (!towards) return;
    const leave = setTimeout(() => router.push(towards, { transitionTypes: [slugOf(towards)!] }), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : GLANCE);
    // Also when somebody left another way: the page stays in memory, and the sun has to rise again.
    return () => {
      clearTimeout(leave);
      setTowards(undefined);
    };
  }, [towards, router]);

  const encounter = () => {
    const strangers = saints.filter(({ slug }, index) => index !== deck.index && !met.includes(slug));
    const somebody = strangers[Math.floor(Math.random() * strangers.length)];
    const href = (somebody ? `/saints/${somebody.slug}` : "/encounter") as Route;
    if (!somebody) return router.push(href);
    router.prefetch(href);
    deck.turnTo(saints.indexOf(somebody));
    setTowards(href);
  };

  return (
    <div className={styles.encounter}>
      <Deck
        shape="fan"
        label="Saints"
        deck={deck}
        cards={saints.map((saint, index) => ({ key: saint.slug, name: saint.name, card: <Morph of="saint" slug={saint.slug}><Cover saint={saint} sizes="20rem" first={index < 2 || index === saints.length - 1} /></Morph> }))}
      />
      <div className={`page type-action ${styles.foot}`}>
        <Counter deck={deck} />
        <DeckControls deck={deck} one="saint">
          <SunButton aria-busy={Boolean(towards)} disabled={Boolean(towards)} onClick={encounter}><span>Encounter <em>a saint</em></span></SunButton>
        </DeckControls>
        {children}
      </div>
    </div>
  );
}
