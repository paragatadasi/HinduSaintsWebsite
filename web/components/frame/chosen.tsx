import clsx from "clsx";
import type { ReactNode } from "react";
import { DeckControls } from "@/components/movement/deck-controls";
import type { DeckState } from "@/components/movement/use-deck";
import { Lean } from "@/components/type/lean";
import { plain } from "@/lib/design/titles";
import styles from "./chosen.module.css";

type Props = {
  title: string;
  /** The small line above it: dates, or a region. */
  over?: ReactNode;
  /** A portrait. On a phone it stands small beside the name, so the choice stays near what it was chosen from. */
  picture?: ReactNode;
  /** Two or three sentences, and whoever belongs to it. */
  children?: ReactNode;
  /** One or two <Action>s that lead on from here. */
  actions?: ReactNode;
  /** Where the things to choose from have an order: arrows to the one before and the one after. */
  deck?: DeckState;
  /** What one of them is: "saint", "place". */
  one?: string;
};

/**
 * What somebody has just chosen on a map, on the timeline or in the sky. It stands beside the thing it was chosen from
 * (class "beside" in styles/layout.css), always in the same place and in the same order.
 */
export function Chosen({ title, over, picture, children, actions, deck, one = "", ...rest }: Props) {
  return (
    <section className={styles.chosen} aria-label="Chosen" {...rest}>
      {deck && <div className={styles.steps}><DeckControls deck={deck} one={one} /></div>}
      <div key={title} className={clsx(styles.what, picture && !children && styles.brief)}>
        {picture && <div className={styles.picture}>{picture}</div>}
        <div className={styles.words}>
          {over && <p className="type-small quiet">{over}</p>}
          <h2 className="type-chapter"><Lean>{title}</Lean></h2>
        </div>
        {children && <div className={styles.more}>{children}</div>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      <p className="unseen" aria-live="polite">{plain(title)}</p>
    </section>
  );
}
