"use client";

import clsx from "clsx";
import { useDeferredValue, useMemo, useState } from "react";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { SearchField } from "@/components/actions/search-field";
import { nameOfYear } from "@/components/map/years";
import { Print } from "@/components/pictures/print";
import { SectionHead } from "@/components/type/section-head";
import { groupBy } from "@/lib/group-by";
import { find, prepare } from "@/lib/library/search";
import type { AtlasPlace } from "./atlas";
import styles from "./places.module.css";

type Props = {
  places: AtlasPlace[];
  chosen?: string;
  year?: number;
  /** Who belongs to a place, or who of them was alive in the chosen year. */
  living: (place: AtlasPlace) => string[];
  onShow: (slug: string) => void;
  onAllEras: () => void;
};

/** Every place: those with a picture as prints, and then all of them by name, like the index of an atlas. */
export function Places({ places, chosen, year, living, onShow, onAllEras }: Props) {
  const [question, setQuestion] = useState("");
  const asked = useDeferredValue(question.trim());
  const shelf = useMemo(() => prepare(places.map((place) => ({ ...place, about: place.region ? [place.region] : [] }))), [places]);
  const found = asked ? find(shelf, asked, Infinity) : places;
  const shown = year === undefined ? found : found.filter((place) => living(place).length > 0);
  const letters = groupBy(shown.toSorted((one, other) => one.title.localeCompare(other.title)), ({ title }) => title.normalize("NFD").charAt(0).toUpperCase());

  return (
    <section className={`page ${styles.places}`}>
      <SectionHead title="*Places*">
        <search className={styles.search}><SearchField label="Search places" value={question} onChange={(event) => setQuestion(event.target.value)} /></search>
      </SectionHead>
      <ul className={`wall-prints ${styles.prints}`}>
        {shown.filter(({ picture }) => picture).map(({ slug, title, region, ground, picture, href, more, pin }) => (
          <li key={slug}><Print title={title} over={region} ground={ground} picture={picture} sizes="(width < 720px) 44vw, 16rem" chosen={slug === chosen} {...(more || !pin ? { action: "Visit", href } : { action: "On the map", onChoose: () => onShow(slug) })} /></li>
        ))}
      </ul>
      {shown.length > 0 ? (
        <>
          <div className={styles.note}>
            <p className="type-small quiet">{year !== undefined && `Alive in ${nameOfYear(year)}. `}<OnTheMap places={shown} /></p>
            {year !== undefined && <Action onClick={onAllEras}>All eras</Action>}
          </div>
          <dl className={styles.index}>
            {[...letters].map(([letter, names]) => (
              <div key={letter}>
                <dt className="type-title">{letter}</dt>
                <dd>{names.map((place) => <Name key={place.slug} place={place} saints={living(place).length} chosen={place.slug === chosen} />)}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <div className={styles.none}>
          {found.length > 0 && year !== undefined
            ? <><p className="type-lead">No saint of {found.length === 1 ? found[0].title : "these places"} was alive in {nameOfYear(year)}.</p><Action onClick={onAllEras} tone="accent">All eras</Action></>
            : <><p className="type-lead">No place by that name.</p><Action href={`/search?q=${encodeURIComponent(asked)}`} arrow="right" tone="accent">Search everything for “{asked}”</Action></>}
        </div>
      )}
      <p className="type-small quiet">Positions are approximate. Map after Bharatlas, LGD_States, 2024 (CC0 / CC BY 4.0).</p>
      <p className="unseen" aria-live="polite">{asked && `${shown.length} found`}</p>
    </section>
  );
}

function Name({ place: { title, region, href, pin }, saints, chosen }: { place: AtlasPlace; saints: number; chosen: boolean }) {
  return (
    <PageLink href={href} className={clsx(styles.name, chosen && styles.chosen)}>
      {pin && <i className={styles.dot} />}
      <span>
        {title}{region && <span className={styles.region}>, {region}</span>}
        {saints > 1 && <span className={styles.saints}>{saints}<span className="unseen"> saints</span></span>}
      </span>
    </PageLink>
  );
}

/** How many of them have a dot, and how many still wait for one. A whole state is neither. */
function OnTheMap({ places }: { places: AtlasPlace[] }) {
  const drawn = places.filter(({ pin }) => pin).length;
  const unknown = places.filter(({ pin, state }) => !pin && !state).length;
  return (
    <>
      {drawn > 0 && <><i className={styles.dot} /> {countOf(drawn)} {drawn === 1 ? "is" : "are"} on the map. </>}
      {unknown > 0 && `${drawn > 0 ? `${unknown} more` : countOf(unknown)} ${unknown === 1 ? "has" : "have"} no position yet.`}
    </>
  );
}

const countOf = (places: number) => (places === 1 ? "1 place" : `${places} places`);
