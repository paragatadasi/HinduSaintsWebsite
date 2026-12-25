"use client";

import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { Counter, DeckControls } from "@/components/movement/deck-controls";
import { offsetOf, useDeck } from "@/components/movement/use-deck";
import { Crop } from "@/components/pictures/crop";
import { Lean } from "@/components/type/lean";
import type { Picture } from "@/lib/library/schema";
import styles from "./about.module.css";

type Props = { title: string; lead: string; faces: Array<{ slug: string; name: string; href: string; picture: Picture }> };

/**
 * Photographs that carry the whole opening, one after the other. Each is somebody to meet. On a phone they stand between
 * the title and the first words, on a laptop beside both. Nothing around them moves when another one comes.
 */
export function Opening({ title, lead, faces }: Props) {
  const deck = useDeck(faces.length);
  const { name, href } = faces[deck.index];
  return (
    <header className={styles.opening} data-ground="night">
      <div className={`page ${styles.title}`}>
        <p className="type-caps accent">A living devotional archive</p>
        <h1 className="type-title"><Lean>{title}</Lean></h1>
      </div>
      <div className={styles.stage}>
        <div className={styles.faces}>
          {/* The two beside the one in front are loaded already, so nobody waits for them. */}
          {faces.map(({ slug, picture }, index) => Math.abs(offsetOf(index, deck.at, deck.count)) <= 1 && (
            <span key={slug} className={styles.face} data-front={index === deck.index} aria-hidden={index !== deck.index}>
              <Crop of={picture} framing="opening" sizes="(width < 1080px) 100vw, 56vw" print={{ ground: "night", toned: true }} first={index === 0} />
            </span>
          ))}
        </div>
        <div className={`page ${styles.who}`}>
          <PageLink href={href} className="type-name"><em>{name}</em></PageLink>
          {deck.count > 1 && <DeckControls deck={deck} one="photograph"><span className={styles.count}><Counter deck={deck} /></span></DeckControls>}
          <p className="unseen" aria-live="polite">{name}</p>
        </div>
      </div>
      <div className={`page ${styles.purpose}`}>
        <p className="type-body">{lead}</p>
        <Action href="#vision" arrow="down" tone="accent" line>Discover our purpose</Action>
      </div>
    </header>
  );
}
