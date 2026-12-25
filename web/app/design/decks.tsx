"use client";

import { SunButton } from "@/components/actions/sun-button";
import { Deck } from "@/components/movement/deck";
import { DeckControls } from "@/components/movement/deck-controls";
import { useDeck } from "@/components/movement/use-deck";
import { Cover, type CoverSaint } from "@/components/pictures/cover";
import { Morph } from "@/components/pictures/morph";
import styles from "./design.module.css";

export function Decks({ saints }: { saints: Array<CoverSaint & { slug: string }> }) {
  const fan = useDeck(saints.length);
  const turning = useDeck(7);
  const row = useDeck(saints.length);
  const cards = saints.map((saint) => ({ key: saint.slug, name: saint.name, card: <Cover saint={saint} sizes="20rem" /> }));
  // A name can be on a page once, so only the first deck has covers that grow into the profile they open.
  const growing = saints.map((saint, index) => ({ ...cards[index], card: <Morph name={`saint-${saint.slug}`}>{cards[index].card}</Morph> }));
  return (
    <div className={styles.decks}>
      <div><Deck shape="fan" label="Saints" deck={fan} cards={growing} /><DeckControls deck={fan} one="saint"><SunButton onClick={() => fan.turn(4)}><span>Encounter <em>a saint</em></span></SunButton></DeckControls></div>
      <div><Deck shape="turning" label="Collections" deck={turning} cards={cards.slice(0, 7)} /><DeckControls deck={turning} one="collection" /></div>
      <div><Deck shape="row" label="Stories" deck={row} cards={cards} /><DeckControls deck={row} one="story" /></div>
    </div>
  );
}
