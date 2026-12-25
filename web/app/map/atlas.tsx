"use client";

import { useMemo, useRef, useState } from "react";
import { Action } from "@/components/actions/action";
import { Finder } from "@/components/actions/finder";
import { Chosen } from "@/components/frame/chosen";
import { IndiaMap, type MapPlace, type Sizes } from "@/components/map/india-map";
import { distance } from "@/components/map/projection";
import { aliveIn, nameOfYear, type Life } from "@/components/map/years";
import { useNamedDeck } from "@/components/movement/use-deck";
import type { CoverSaint } from "@/components/pictures/cover";
import { SmallCovers } from "@/components/shelves/small-covers";
import { Lean } from "@/components/type/lean";
import type { Ground, Picture } from "@/lib/library/schema";
import styles from "./atlas.module.css";
import { Places } from "./places";
import { Years } from "./years";

export type AtlasSaint = CoverSaint & Life & { shortName: string };
export type AtlasPlace = {
  slug: string;
  title: string;
  region?: string;
  href: string;
  /** A whole state is no point on a map. Its shape is tinted instead. */
  state: boolean;
  shape?: string;
  ground: Ground;
  picture?: Picture;
  summary?: string;
  /** Its page has something to read, and tells more than the map can. */
  more: boolean;
  saints: string[];
  /** Absent for a place whose position is not known. */
  pin?: Pick<MapPlace, "spot" | "side" | "print" | "named"> & { near: string[] };
};

type Props = {
  places: AtlasPlace[];
  saints: Record<string, AtlasSaint>;
  /** The years the slider stops at. */
  years: number[];
  sizes: Sizes;
};

/** The visit begins at a place with a print, a text and two people. As long as it is not on the map, at the one with most people. */
const FIRST = "dakshineswar-in";
const startOf = (places: AtlasPlace[]) => {
  const drawn = places.filter(({ pin }) => pin).toSorted((one, other) => other.saints.length - one.saints.length);
  return Math.max(0, places.indexOf(drawn.find(({ slug }) => slug === FIRST) ?? drawn[0]));
};

/** The map, what was chosen on it, and the list of all places. One choice and one year hold for all three. */
export function Atlas({ places, saints, years, sizes }: Props) {
  const map = useRef<HTMLDivElement>(null);
  /** 0 is all eras, 1 the first of the years. */
  const [stop, setStop] = useState(0);
  const year = stop ? years[stop - 1] : undefined;
  const deck = useNamedDeck(places.map(({ slug }) => slug), startOf(places), {
    beside: () => year?.toString(),
    onAsked: (asked) => setStop(years.indexOf(Number(asked)) + 1)
  });

  // Some names occur twice, and the region tells them apart.
  const names = useMemo(() => places.map(({ slug, title, region }) => ({ key: slug, title: region ? `${title}, ${region}` : title })), [places]);

  const living = (place: AtlasPlace) => (year === undefined ? place.saints : place.saints.filter((slug) => aliveIn(saints[slug], year)));
  const awake = places.filter((place) => year === undefined || living(place).length > 0);
  const chosen = awake.includes(places[deck.index]) ? places[deck.index] : nearestTo(places[deck.index], awake);

  const choose = (slug: string) => {
    if (!awake.some((place) => place.slug === slug)) setStop(0);
    deck.turnTo(places.findIndex((place) => place.slug === slug));
  };
  // What was chosen beside the map: the arrow keys go on from there.
  const goTo = (slug: string) => {
    choose(slug);
    map.current!.querySelector<HTMLElement>(`[data-place="${slug}"]`)?.focus({ preventScroll: true });
  };
  const show = (slug: string) => {
    goTo(slug);
    map.current!.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const drawn = places
    .flatMap((place) => (place.pin ? [{ slug: place.slug, name: place.title, ...place.pin, saints: living(place).length, resting: !awake.includes(place) }] : []))
    .toSorted((one, other) => one.spot.y - other.spot.y);

  return (
    <>
      <div className={`page beside ${styles.atlas}`}>
        <div className={styles.sheet}>
          <h1 className={`type-display ${styles.title}`}><Lean>Across *India*</Lean></h1>
          <div className={styles.finder}><Finder label="Find a place" items={names} onChoose={choose} none="No place by that name." /></div>
          <div ref={map} className={styles.map}><IndiaMap places={drawn} sizes={sizes} chosen={chosen?.slug} state={chosen?.shape} onChoose={choose} /></div>
          <div className={styles.years}><Years years={years} stop={stop} onStop={setStop} places={awake.length} /></div>
        </div>
        {chosen && <ChosenPlace place={chosen} people={living(chosen).map((slug) => ({ slug, ...saints[slug] }))} year={year} near={(chosen.pin?.near ?? []).flatMap((slug) => awake.find((place) => place.slug === slug) ?? [])} onChoose={goTo} />}
      </div>
      <Places places={places} chosen={chosen?.slug} year={year} living={living} onShow={show} onAllEras={() => setStop(0)} />
    </>
  );
}

type ChosenProps = {
  place: AtlasPlace;
  /** Everybody who belongs to it, or everybody who was alive in the chosen year. */
  people: Array<AtlasSaint & { slug: string }>;
  year?: number;
  near: AtlasPlace[];
  onChoose: (slug: string) => void;
};

function ChosenPlace({ place: { title, region, state, href, summary, pin, saints }, people, year, near, onChoose }: ChosenProps) {
  const dated = people.find(({ from }) => from !== undefined);
  const all = saints.length === 1 ? "1 saint" : `${saints.length || "No"} saints`;
  const count = year === undefined ? all : `${people.length < saints.length ? `${people.length} of ${all}` : `${all},`} alive in ${nameOfYear(year)}`;
  return (
    <Chosen
      title={title}
      over={[state ? "The whole state" : region, count].filter(Boolean).join(" · ")}
      actions={
        <>
          <Action href={href} tone="accent">Visit {title}</Action>
          {dated && <Action href={`/timeline#${dated.slug}`}>{dated.shortName} on the timeline</Action>}
          {near.length > 0 && (
            <div className={styles.near}>
              <p className="type-small quiet">Close by</p>
              {near.map(({ slug, title: name }) => <Action key={slug} tone="quiet" onClick={() => onChoose(slug)}>{name}</Action>)}
            </div>
          )}
        </>
      }
    >
      {summary && <p className="type-body"><Lean>{summary}</Lean></p>}
      <SmallCovers saints={people} label={`Saints of ${title}`} />
      {!pin && !state && <p className="type-small quiet">Not on the map yet.</p>}
    </Chosen>
  );
}

/** In a year in which nobody from the chosen place was alive, the nearest place with somebody steps in. */
function nearestTo({ pin }: AtlasPlace, places: AtlasPlace[]): AtlasPlace | undefined {
  const drawn = places.filter((place) => place.pin);
  if (!pin || !drawn.length) return drawn[0] ?? places[0];
  return drawn.toSorted((one, other) => distance(one.pin!.spot, pin.spot) - distance(other.pin!.spot, pin.spot))[0];
}
