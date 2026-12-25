"use client";

import { Action } from "@/components/actions/action";
import { Finder } from "@/components/actions/finder";
import { Chosen } from "@/components/frame/chosen";
import type { PaperMapView } from "@/components/map/arrange";
import { PaperMap } from "@/components/map/paper-map";
import { Deck } from "@/components/movement/deck";
import { DeckControls } from "@/components/movement/deck-controls";
import { Encounter } from "@/components/movement/encounter";
import { useDeck, useNamedDeck } from "@/components/movement/use-deck";
import { Way } from "@/components/movement/way";
import { Cover, type CoverSaint } from "@/components/pictures/cover";
import { Medallion } from "@/components/pictures/medallion";
import { Picture } from "@/components/pictures/picture";
import { SmallCovers } from "@/components/shelves/small-covers";
import type { Place } from "@/lib/library/records";
import styles from "./design.module.css";

export function Decks({ greeting, saints }: Record<"greeting" | "saints", Array<CoverSaint & { slug: string }>>) {
  const turning = useDeck(7);
  const row = useDeck(saints.length);
  const cards = saints.map((saint) => ({ key: saint.slug, name: saint.name, card: <Cover saint={saint} inDeck sizes="20rem" /> }));
  return (
    <div className={styles.decks}>
      <Encounter saints={greeting}><Action href="/saints" arrow="right">All saints</Action></Encounter>
      <div><Deck shape="turning" label="Collections" deck={turning} cards={cards.slice(0, 7)} /><DeckControls deck={turning} one="collection" /></div>
      <div><Deck shape="row" label="Stories" deck={row} cards={cards} /><DeckControls deck={row} one="story" /></div>
    </div>
  );
}

/** A way, and beside it what was chosen on it. A name leads there as well. */
export function Choosing({ places }: { places: Array<Pick<Place, "slug" | "name" | "href" | "region" | "summary"> & { picture: NonNullable<Place["picture"]> }> }) {
  const deck = useNamedDeck(places.map(({ slug }) => slug));
  const { name, href, region, summary, picture } = places[deck.index];
  const stops = places.map((place, index) => ({ key: place.slug, name: place.name, sign: String(index + 1), picture: place.picture }));
  return (
    <div className="beside">
      <div className={styles.decks}>
        <Finder label="Find a place" items={places.map((place) => ({ key: place.slug, title: place.name, about: [place.region ?? ""], picture: <Medallion name={place.name} size="2.2em" /> }))} onChoose={(key) => deck.turnTo(places.findIndex(({ slug }) => slug === key))} />
        <Way deck={deck} label="Some places" stops={stops} />
        <Way deck={{ ...deck, index: deck.index % 4 }} label="The first four" stops={stops.slice(0, 4).map((stop, index) => ({ ...stop, sign: ["Dawn", "Dusk", "Night", "Moonrise"][index] }))} named />
      </div>
      <Chosen deck={deck} one="place" title={name} over={region} picture={<Picture of={picture} sizes="20rem" />} actions={<><Action href={href} arrow="right" tone="accent">Visit {name}</Action><Action href="/map">On the map</Action></>}>
        {summary && <p className="type-body">{summary}</p>}
      </Chosen>
    </div>
  );
}

/** Some places on the paper map. Those that lie close together share one finger, and the arrow keys go through them. */
export function OnTheMap({ view, saints }: { view: PaperMapView; saints: Array<CoverSaint & { slug: string }> }) {
  const deck = useDeck(view.places.length);
  const { slug, name } = view.places[deck.index];
  return (
    <div className="beside">
      <PaperMap view={view} chosen={slug} onChoose={(place) => deck.turnTo(view.places.findIndex((other) => other.slug === place))} />
      <Chosen deck={deck} one="place" title={name}><SmallCovers saints={saints} label={`Saints of ${name}`} /></Chosen>
    </div>
  );
}
