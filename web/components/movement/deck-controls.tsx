"use client";

import type { ReactNode } from "react";
import { IconButton } from "@/components/actions/icon-button";
import styles from "./deck-controls.module.css";
import type { DeckState } from "./use-deck";

/** Back, and on. What stands between them is the counter, or the sun. */
export function DeckControls({ deck, one, children }: { deck: DeckState; /** What one card is: "saint", "story". */ one: string; children?: ReactNode }) {
  return (
    <div className={styles.controls}>
      <IconButton icon="arrow-left" label={`Previous ${one}`} onClick={() => deck.turn(-1)} />
      {children ?? <Counter deck={deck} />}
      <IconButton icon="arrow-right" label={`Next ${one}`} onClick={() => deck.turn(1)} />
    </div>
  );
}

/** 05 / 22. For the eye only: the deck itself says aloud which card is in front. */
export function Counter({ deck }: { deck: DeckState }) {
  const two = (value: number) => String(value).padStart(2, "0");
  return <span className={`type-action ${styles.counter}`} aria-hidden="true">{two(deck.index + 1)} <span className="accent">/</span> {two(deck.count)}</span>;
}
