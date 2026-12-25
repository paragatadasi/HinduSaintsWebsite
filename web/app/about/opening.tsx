"use client";

import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { Hero } from "@/components/frame/hero";
import { DeckControls } from "@/components/movement/deck-controls";
import { offsetOf, useDeck } from "@/components/movement/use-deck";
import { Crop } from "@/components/pictures/crop";
import type { Picture } from "@/lib/library/schema";
import styles from "./about.module.css";

type Props = { title: string; lead: string; faces: Array<{ slug: string; name: string; href: string; picture: Picture }> };

/** Photographs that carry the whole opening, one after the other. Each is somebody to meet. */
export function Opening({ title, lead, faces }: Props) {
  const deck = useDeck(faces.length);
  const { name, href } = faces[deck.index];
  return (
    <div className={styles.opening} data-ground="night">
      <Hero
        title={title}
        ground="night"
        over="A living devotional archive"
        lead={lead}
        picture={
          <span className={styles.faces}>
            {/* The two beside the one in front are loaded already, so nobody waits for them. */}
            {faces.map(({ slug, picture }, index) => Math.abs(offsetOf(index, deck.at, deck.count)) <= 1 && (
              <span key={slug} className={styles.face} data-front={index === deck.index} aria-hidden={index !== deck.index}>
                <Crop of={picture} framing="opening" sizes="(width < 720px) 100vw, 50vw" print={{ ground: "night", toned: true }} first={index === 0} />
              </span>
            ))}
          </span>
        }
      >
        <Action href="#vision" arrow="down" tone="accent" line>Discover our purpose</Action>
      </Hero>
      <div className={`page ${styles.who}`}>
        <PageLink href={href} className="type-name"><em>{name}</em></PageLink>
        {deck.count > 1 && <DeckControls deck={deck} one="photograph" />}
        <p className="unseen" aria-live="polite">{name}</p>
      </div>
    </div>
  );
}
