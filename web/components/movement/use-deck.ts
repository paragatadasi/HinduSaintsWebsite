"use client";

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { keepInAddress } from "@/lib/address";

/** Which card of a deck is in front, and how to turn to another one. Share it between <Deck>, its controls and a list of names. */
export type DeckState = {
  count: number;
  /** Runs on without end: in a deck of seven, 7 is the first card again, one turn later. So a deck never spins back. */
  at: number;
  /** The card in front, 0 to count − 1. */
  index: number;
  turn: (by: number) => void;
  turnTo: (index: number) => void;
  /** Writes a card into the address of the page, if that names the one in front. Whoever comes back finds it there. */
  keep?: (index: number) => void;
};

export function useDeck(count: number, start = 0): DeckState {
  const [at, setAt] = useState(start);
  const turn = useCallback((by: number) => setAt((now) => now + by), []);
  const turnTo = useCallback((index: number) => setAt((now) => now + offsetOf(index, now, count)), [count]);
  return useMemo(() => ({ count, at, index: around(at, count), turn, turnTo }), [count, at, turn, turnTo]);
}

/** Something else that is chosen on the same page: what it is beside a name, and who hears what an address says about it. More than one stand behind each other, with a colon between them. */
type Second = { beside: (name: string) => string | undefined; onAsked: (value: string | undefined, name: string) => void };

/**
 * The same for things that have a page or a place of their own: whichever was chosen stands in the address (/map#puri),
 * and behind a colon what was chosen with it (/map#puri:1900). It can be linked to, and is still chosen when somebody
 * comes back. It never adds a step to the way back.
 */
export function useNamedDeck(slugs: readonly string[], start = 0, second?: Second): DeckState {
  const deck = useDeck(slugs.length, start);
  const { index, turnTo } = deck;
  const named = slugs.join(" ");
  const choice = [slugs[index], second?.beside(slugs[index])].filter(Boolean).join(":");
  const written = useRef(choice);
  const onAsked = useEffectEvent((value: string | undefined, name: string) => second?.onAsked(value, name));

  // Next scrolls to the element with the name from the address. Finding none, it would leave the new page as far down as
  // the last one was. So the whole page carries that name while it arrives, and a link begins at its top.
  useLayoutEffect(() => {
    const asked = location.hash.slice(1);
    if (!named.split(" ").includes(asked.split(":")[0]) || document.getElementById(asked)) return;
    document.body.id = asked;
    queueMicrotask(() => document.body.removeAttribute("id"));
  }, [named]);

  useEffect(() => {
    const look = () => {
      const asked = location.hash.slice(1);
      const [name, ...more] = asked.split(":");
      const found = named.split(" ").indexOf(name);
      if (found < 0) return;
      written.current = asked;
      turnTo(found);
      onAsked(more.join(":") || undefined, name);
    };
    look();
    addEventListener("hashchange", look);
    return () => removeEventListener("hashchange", look);
  }, [named, turnTo]);

  useEffect(() => {
    if (choice === written.current) return;
    const page = location.pathname;
    // Only once somebody has settled: Safari refuses the hundredth change within half a minute.
    const settled = setTimeout(() => {
      // They may have gone on to the next page, whose address this would change.
      if (location.pathname !== page) return;
      written.current = choice;
      keepInAddress(choice);
    }, 400);
    return () => clearTimeout(settled);
  }, [choice]);

  const keep = useCallback((asked: number) => {
    written.current = named.split(" ")[asked];
    keepInAddress(written.current);
  }, [named]);
  return useMemo(() => ({ ...deck, keep }), [deck, keep]);
}

/** The shortest way from the card in front to another one: −2 is two to the left. */
export const offsetOf = (index: number, at: number, count: number) => around(index - at + count / 2, count) - count / 2;

/** Which card lies at any place of a deck that runs on without end. */
export const around = (value: number, count: number) => ((value % count) + count) % count;
