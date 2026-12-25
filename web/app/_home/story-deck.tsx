"use client";

import type { ReactNode } from "react";
import { Deck } from "@/components/movement/deck";
import { DeckControls } from "@/components/movement/deck-controls";
import { useDeck } from "@/components/movement/use-deck";
import styles from "./home.module.css";

/** Posters side by side, the first one in the middle. */
export function StoryDeck({ stories }: { stories: Array<{ key: string; name: string; card: ReactNode }> }) {
  const deck = useDeck(stories.length);
  return (
    <div className={styles.stories}>
      <Deck shape="row" label="Stories" deck={deck} cards={stories} />
      {stories.length > 1 && <DeckControls deck={deck} one="story" />}
    </div>
  );
}
