import type { ReactNode } from "react";
import styles from "./deck-lines.module.css";
import type { DeckState } from "./use-deck";

/** A few words about the card in front. They change with it. */
export const DeckLines = ({ deck, lines }: { deck: DeckState; lines: Array<{ key: string; line: ReactNode }> }) => (
  <div className={styles.lines}>
    {lines.map(({ key, line }, position) => <div key={key} className={styles.line} data-front={position === deck.index}>{line}</div>)}
  </div>
);
