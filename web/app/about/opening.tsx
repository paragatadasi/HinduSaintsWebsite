"use client";

import type { ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { Deck } from "@/components/movement/deck";
import { Counter, DeckControls } from "@/components/movement/deck-controls";
import { useDeck } from "@/components/movement/use-deck";
import { Crop } from "@/components/pictures/crop";
import { Lean } from "@/components/type/lean";
import type { Picture } from "@/lib/library/schema";
import styles from "./about.module.css";

type Props = { title: string; lead: ReactNode; faces: Array<{ slug: string; name: string; href: string; picture: Picture }> };

/**
 * Photographs that carry the whole opening, one after the other. Each is somebody to meet. On a phone they stand between
 * the title and the first words, on a laptop beside both. Nothing around them moves when another one comes.
 */
export function Opening({ title, lead, faces }: Props) {
  const deck = useDeck(faces.length);
  const cards = faces.map(({ slug, name, href, picture }, index) => ({
    key: slug,
    name,
    card: (
      <PageLink href={href} className={styles.photograph}>
        <span className={styles.sinking}><span className={styles.fitted}><Crop of={picture} framing="opening" sizes="(width < 720px) 100vw, 56vw" first={index === 0} decorative /></span></span>
        <span className={`type-name ${styles.name}`}><em>{name}</em></span>
      </PageLink>
    )
  }));
  return (
    <header className={styles.opening} data-ground="charcoal">
      <div className={`page ${styles.title}`}>
        <p className="type-caps accent">A living devotional archive</p>
        <h1 className="type-title"><Lean>{title}</Lean></h1>
      </div>
      <div className={styles.stage}>
        <Deck deck={deck} label="Photographs of saints" shape="dissolve" cards={cards} />
        {deck.count > 1 && <div className={styles.turns}><DeckControls deck={deck} one="photograph"><span className={styles.count}><Counter deck={deck} /></span></DeckControls></div>}
      </div>
      <div className={`page ${styles.purpose}`}>
        <p className="type-body">{lead}</p>
        <Action href="#vision" arrow="down" tone="accent" line>Discover our purpose</Action>
      </div>
    </header>
  );
}
