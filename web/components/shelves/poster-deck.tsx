"use client";

import type { ReactNode } from "react";
import { Deck } from "@/components/movement/deck";
import { DeckControls } from "@/components/movement/deck-controls";
import { DeckLines } from "@/components/movement/deck-lines";
import { useDeck } from "@/components/movement/use-deck";
import styles from "./poster-deck.module.css";

type Props = {
  /** What the posters are, for whoever does not see them: "Stories". */
  label: string;
  /** What one of them is: "story". */
  one: string;
  /** `line` is a few words about it, below the row for as long as it is in front. */
  posters: Array<{ key: string; name: string; card: ReactNode; line?: ReactNode }>;
};

/** Posters side by side, the first one in the middle. The row has no end. */
export function PosterDeck({ label, one, posters }: Props) {
  const deck = useDeck(posters.length);
  return (
    <div className={styles.posters}>
      <div>
        <Deck shape="row" label={label} deck={deck} cards={posters} />
        {posters.length > 1 && <DeckControls deck={deck} one={one} />}
      </div>
      {posters.some(({ line }) => line) && <DeckLines deck={deck} lines={posters.map(({ key, line }) => ({ key, line }))} />}
    </div>
  );
}
