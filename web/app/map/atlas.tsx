"use client";

import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { Action } from "@/components/actions/action";
import { Finder } from "@/components/actions/finder";
import { Chosen } from "@/components/frame/chosen";
import { drawLives, isOnLine } from "@/components/map/lives";
import { LivesLine } from "@/components/map/lives-line";
import { distance } from "@/components/map/projection";
import { SaintsMap, type SaintsPlace } from "@/components/map/saints-map";
import { nameOfYear } from "@/components/map/years";
import { useNamedDeck } from "@/components/movement/use-deck";
import { SmallCovers } from "@/components/shelves/small-covers";
import { Lean } from "@/components/type/lean";
import styles from "./atlas.module.css";
import { aboutOf, livingIn, type AtlasPlace, type AtlasSaint } from "./living";
import { Places } from "./places";

type Props = { places: AtlasPlace[]; saints: Record<string, AtlasSaint> };

/** The visit begins at a place with a print, a text and two people. As long as it is not on the map, at the one with most people. */
const FIRST = "dakshineswar-in";
const startOf = (places: AtlasPlace[]) => {
  const drawn = places.filter(({ pin }) => pin).toSorted((one, other) => other.saints.length - one.saints.length);
  return Math.max(0, places.indexOf(drawn.find(({ slug }) => slug === FIRST) ?? drawn[0]));
};

/** As many portraits stand beside a place. */
const FACES = 3;

/** The map, what was chosen on it, and the list of all places. One choice and one year hold for all three. */
export function Atlas({ places, saints }: Props) {
  const map = useRef<HTMLDivElement>(null);
  const lives = useMemo(() => [...new Set(places.flatMap(({ pin, saints: here }) => (pin ? here : [])))].map((slug) => ({ ...saints[slug], name: saints[slug].shortName })), [places, saints]);
  const [year, setYear] = useState<number>();
  const deck = useNamedDeck(places.map(({ slug }) => slug), startOf(places), {
    beside: () => year?.toString(),
    onAsked: (asked) => setYear(isOnLine(drawLives(lives), Number(asked)) ? Number(asked) : undefined)
  });

  // Some names occur twice, and the region tells them apart.
  const names = useMemo(() => places.map((place) => ({ key: place.slug, title: place.region ? `${place.title}, ${place.region}` : place.title, about: aboutOf(place, saints) })), [places, saints]);

  // A place chosen by hand comes back as soon as one of its saints was living.
  const asked = places[deck.index];
  const chosen = livingIn(asked, saints, year).length || year === undefined ? asked : closestTo(asked, places.filter((place) => place.pin && livingIn(place, saints, year).length));

  const drawn = useMemo(() => places.flatMap((place): SaintsPlace[] => {
    const { slug, title, pin, picture, saints: here } = place;
    const living = livingIn(place, saints, year);
    if (!pin) return [];
    return [{ slug, name: title, ...pin, faces: living.slice(0, FACES).map((who) => ({ slug: who, ...saints[who] })), print: picture, note: here.length ? countOf(living.length, year) : undefined, resting: year !== undefined && !living.length }];
  }).toSorted((one, other) => one.spot.y - other.spot.y), [places, saints, year]);

  const { turnTo } = deck;
  const choose = useCallback((slug: string) => {
    const place = places.findIndex((other) => other.slug === slug);
    setYear((now) => (livingIn(places[place], saints, now).length ? now : undefined));
    turnTo(place);
  }, [places, saints, turnTo]);
  const showOnMap = useCallback((slug: string) => {
    choose(slug);
    map.current!.querySelector<HTMLElement>(`[data-place="${slug}"]`)?.focus({ preventScroll: true });
    map.current!.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [choose]);
  const showAllEras = useCallback(() => setYear(undefined), []);

  // The wall below the map has hundreds of places. It follows when there is time, so a finger never waits for it.
  const [calmYear, calmChosen] = [useDeferredValue(year), useDeferredValue(chosen?.slug)];
  return (
    <>
      <div className={`page beside ${styles.atlas}`}>
        <div className={styles.head}>
          <h1 className={`type-title ${styles.title}`}><Lean>Across *India*</Lean></h1>
          <div className={styles.finder}><Finder label="Find a place" tucked items={names} onChoose={choose} none="No place by that name." /></div>
        </div>
        <div className={styles.sheet}>
          <div ref={map} className={styles.map}><SaintsMap places={drawn} chosen={chosen?.slug} state={chosen?.shape} onChoose={choose} /></div>
          <div className={styles.lives}><LivesLine lives={lives} year={year} onYear={setYear} /></div>
        </div>
        <div>
          {chosen
            ? <ChosenPlace place={chosen} people={livingIn(chosen, saints, year).map((slug) => ({ slug, ...saints[slug] }))} year={year} />
            : <Nobody year={year!} onAllEras={showAllEras} />}
        </div>
      </div>
      <Places places={places} saints={saints} chosen={calmChosen} year={calmYear} onShow={showOnMap} onAllEras={showAllEras} />
    </>
  );
}

const countOf = (saints: number, year?: number) => `${saints} ${saints === 1 ? "saint" : "saints"}${year === undefined ? "" : ` living in ${nameOfYear(year)}`}`;

function ChosenPlace({ place: { title, region, state, href, summary, pin, saints }, people, year }: { place: AtlasPlace; people: Array<AtlasSaint & { slug: string }>; year?: number }) {
  return (
    <Chosen
      title={title}
      over={[state ? "The whole state" : region, saints.length > 0 && countOf(people.length, year)].filter(Boolean).join(" · ")}
      actions={<Action href={href} tone="quiet" line>Explore {title}</Action>}
    >
      {summary && <p className="type-body"><Lean>{summary}</Lean></p>}
      <SmallCovers saints={people} label={`Saints of ${title}`} />
      {!pin && !state && <p className="type-small quiet">Not on the map yet.</p>}
    </Chosen>
  );
}

/** A year between two lives. */
function Nobody({ year, onAllEras }: { year: number; onAllEras: () => void }) {
  return (
    <Chosen title={nameOfYear(year)} over="Across India" actions={<Action onClick={onAllEras} tone="quiet" line>All eras</Action>}>
      <p className="type-body">No life on this map has recorded dates that reach this year. Choose another year, or go back to all eras.</p>
    </Chosen>
  );
}

/** In a year in which nobody from the chosen place was living, the closest place with somebody steps in. */
const closestTo = ({ pin }: AtlasPlace, others: AtlasPlace[]): AtlasPlace | undefined =>
  (pin ? others.toSorted((one, other) => distance(one.pin!.spot, pin.spot) - distance(other.pin!.spot, pin.spot))[0] : others[0]);
