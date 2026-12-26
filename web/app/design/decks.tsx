"use client";

import { useState } from "react";
import { Action } from "@/components/actions/action";
import { Finder } from "@/components/actions/finder";
import { Chosen } from "@/components/frame/chosen";
import { Leaf } from "@/components/frame/leaf";
import { LivesLine } from "@/components/map/lives-line";
import { SaintsMap, type SaintsPlace } from "@/components/map/saints-map";
import type { Life } from "@/components/map/years";
import { Deck } from "@/components/movement/deck";
import { Counter, DeckControls } from "@/components/movement/deck-controls";
import { Encounter } from "@/components/movement/encounter";
import { useDeck, useNamedDeck } from "@/components/movement/use-deck";
import { Cover, type CoverSaint } from "@/components/pictures/cover";
import { Crop } from "@/components/pictures/crop";
import { Medallion } from "@/components/pictures/medallion";
import { Picture } from "@/components/pictures/picture";
import type { Place } from "@/lib/library/records";
import styles from "./design.module.css";

export function Decks({ greeting, saints }: Record<"greeting" | "saints", Array<CoverSaint & { slug: string }>>) {
  const turning = useDeck(7);
  const row = useDeck(saints.length);
  const sinking = useDeck(4);
  const cards = saints.map((saint) => ({ key: saint.slug, name: saint.name, card: <Cover saint={saint} inDeck sizes="20rem" /> }));
  const photographs = saints.filter(({ portrait }) => portrait).slice(0, 4).map(({ slug, name, portrait }) => ({ key: slug, name, card: <Crop of={portrait!} framing="opening" sizes="20rem" /> }));
  return (
    <div className={styles.decks}>
      <Encounter saints={greeting}><Action href="/saints" tone="accent" line>All saints</Action></Encounter>
      <div><Deck shape="turning" label="Collections" deck={turning} cards={cards.slice(0, 7)} /><DeckControls deck={turning} one="collection" /></div>
      <div><Deck shape="row" label="Stories" deck={row} cards={cards} /><DeckControls deck={row} one="story" /></div>
      <div className={styles.dissolving} data-ground="charcoal"><Deck shape="dissolve" label="Photographs" deck={sinking} cards={photographs} /><DeckControls deck={sinking} one="photograph"><Counter deck={sinking} /></DeckControls></div>
    </div>
  );
}

/** Somebody asks for a name, and beside it stands what they chose. */
export function Choosing({ places }: { places: Array<Pick<Place, "slug" | "name" | "href" | "region" | "summary"> & { picture: NonNullable<Place["picture"]> }> }) {
  const deck = useNamedDeck(places.map(({ slug }) => slug));
  const { name, href, region, summary, picture } = places[deck.index];
  return (
    <div className="beside">
      <div>
        <Finder label="Find a place" items={places.map((place) => ({ key: place.slug, title: place.name, about: [place.region ?? ""], picture: <Medallion name={place.name} size="2.2em" /> }))} onChoose={(key) => deck.turnTo(places.findIndex(({ slug }) => slug === key))} />
      </div>
      <Chosen deck={deck} one="place" title={name} over={region} picture={<Picture of={picture} sizes="20rem" />} actions={<><Action href={href} arrow="right" tone="accent">Visit {name}</Action><Action href="/map">On the map</Action></>}>
        {summary && <p className="type-body">{summary}</p>}
      </Chosen>
    </div>
  );
}

/** What somebody asks for, on a leaf over the page. */
export function OnALeaf({ saints }: { saints: Array<CoverSaint & { slug: string }> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Action line onClick={() => setOpen(true)}>Lay a leaf over this page</Action>
      <Leaf title="Some *names*" open={open} onClose={() => setOpen(false)}>
        <ul>{saints.map(({ slug, name }) => <li key={slug} className="type-name">{name}</li>)}</ul>
      </Leaf>
    </>
  );
}

/** The map of the saints with a few places, and the line of lives with everybody. On the page of the map both know of each other. */
export function OnTheMap({ places, lives }: { places: SaintsPlace[]; lives: Array<Life & { name: string }> }) {
  const [slug, setSlug] = useState(places[0].slug);
  const [year, setYear] = useState<number>();
  return (
    <div className="beside">
      <SaintsMap places={places} chosen={slug} onChoose={setSlug} />
      <LivesLine lives={lives} year={year} onYear={setYear} />
    </div>
  );
}
