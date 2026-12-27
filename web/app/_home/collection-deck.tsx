"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Deck } from "@/components/movement/deck";
import { DeckControls } from "@/components/movement/deck-controls";
import { useDeck } from "@/components/movement/use-deck";
import { middleOf } from "@/lib/design/assortment";
import styles from "./collection-deck.module.css";

type Props = { collections: Array<{ key: string; name: string; href: string; tagline?: string; card: ReactNode }> };

/** Long enough that a pointer on its way through the list does not turn the deck at every name. */
const RESTING = 85;

/**
 * The names of all collections, and beside them their posters on a turntable. The name and the poster in front belong
 * together: whichever is chosen brings the other one along. It begins in the middle, with posters and names to both sides.
 */
export function CollectionDeck({ collections }: Props) {
  const deck = useDeck(collections.length, middleOf(collections.length));
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** A finger cannot rest on a name to see its poster. So its first touch does that, and the second opens. */
  const peeking = useRef(false);
  useEffect(() => () => clearTimeout(resting.current), []);

  return (
    <div className={styles.collections}>
      <ol className={styles.names}>
        {collections.map(({ key, name, href }, position) => (
          <li
            key={key}
            onPointerEnter={({ pointerType }) => {
              if (pointerType === "mouse") resting.current = setTimeout(() => deck.turnTo(position), RESTING);
            }}
            onPointerLeave={() => clearTimeout(resting.current)}
            onPointerDown={({ pointerType }) => (peeking.current = pointerType !== "mouse" && position !== deck.index)}
            onFocusCapture={() => deck.turnTo(position)}
            onClickCapture={(event) => {
              if (!peeking.current) return;
              peeking.current = false;
              event.preventDefault();
              // In Safari a link that was touched is not in focus, so nothing has turned the deck yet.
              deck.turnTo(position);
            }}
          >
            <PageLink href={href} className={styles.name} aria-current={position === deck.index || undefined}>
              <span className={`type-action ${styles.number}`} aria-hidden="true">{String(position + 1).padStart(2, "0")}</span>
              <span className="type-name">{name}</span>
              <Icon name="arrow-right" />
            </PageLink>
          </li>
        ))}
      </ol>
      <div className={styles.stage}>
        <Deck shape="turning" label="Collections" deck={deck} cards={collections} />
        <DeckControls deck={deck} one="collection" />
        <div className={styles.taglines}>
          {collections.map(({ key, tagline }, position) => <p key={key} className="type-body quiet" data-front={position === deck.index}><em>{tagline}</em></p>)}
        </div>
      </div>
    </div>
  );
}
