"use client";

import { useCallback, useMemo, useState } from "react";

/** Which card of a deck is in front, and how to turn to another one. Share it between <Deck>, its controls and a list of names. */
export type DeckState = {
  count: number;
  /** Runs on without end: in a deck of seven, 7 is the first card again, one turn later. So a deck never spins back. */
  at: number;
  /** The card in front, 0 to count − 1. */
  index: number;
  turn: (by: number) => void;
  turnTo: (index: number) => void;
};

export function useDeck(count: number, start = 0): DeckState {
  const [at, setAt] = useState(start);
  const turn = useCallback((by: number) => setAt((now) => now + by), []);
  const turnTo = useCallback((index: number) => setAt((now) => now + offsetOf(index, now, count)), [count]);
  return useMemo(() => ({ count, at, index: around(at, count), turn, turnTo }), [count, at, turn, turnTo]);
}

/** The shortest way from the card in front to another one: −2 is two to the left. */
export const offsetOf = (index: number, at: number, count: number) => around(index - at + count / 2, count) - count / 2;

const around = (value: number, count: number) => ((value % count) + count) % count;
