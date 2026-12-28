"use client";

import clsx from "clsx";
import { memo, useDeferredValue, useMemo, useState } from "react";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { SearchField } from "@/components/actions/search-field";
import { nameOfYear } from "@/components/map/years";
import { Print } from "@/components/pictures/print";
import { Disclosure } from "@/components/reading/disclosure";
import { SectionHead } from "@/components/type/section-head";
import { groupBy } from "@/lib/group-by";
import { find, prepare } from "@/lib/library/search";
import { aboutOf, livingIn, type AtlasPlace, type AtlasSaint } from "./living";
import styles from "./places.module.css";

type Props = {
  places: AtlasPlace[];
  saints: Record<string, AtlasSaint>;
  chosen?: string;
  year?: number;
  onShow: (slug: string) => void;
  onAllEras: () => void;
};

/** Every place: those with a picture as prints, and then all of them by name, like the index of an atlas. */
export const Places = memo(function Places({ places, saints, chosen, year, onShow, onAllEras }: Props) {
  const [question, setQuestion] = useState("");
  const asked = useDeferredValue(question.trim());
  const shelf = useMemo(() => prepare(places.map((place) => ({ ...place, about: aboutOf(place, saints) }))), [places, saints]);
  const found = asked ? find(shelf, asked, Infinity) : places;
  const shown = year === undefined ? found : found.filter((place) => livingIn(place, saints, year).length > 0);
  const printed = shown.filter(({ picture }) => picture);

  return (
    <section className={`page ${styles.places}`}>
      <SectionHead title="*Places*">
        <search className={styles.search}><SearchField label="Search places" value={question} onChange={(event) => setQuestion(event.target.value)} /></search>
      </SectionHead>
      {year !== undefined && shown.length > 0 && <div className={styles.note}><p className="type-action quiet">Saints living in {nameOfYear(year)}</p><Action onClick={onAllEras} tone="quiet" line>All eras</Action></div>}
      {printed.length > 0 && (
        <ul className="wall-prints">
          {printed.map((place) => <li key={place.slug}><PlacePrint place={place} chosen={place.slug === chosen} onShow={onShow} /></li>)}
        </ul>
      )}
      {!shown.length && (
        <div className={styles.none}>
          {found.length > 0 && year !== undefined
            ? <><p className="type-lead">No saint of {found.length === 1 ? found[0].title : "these places"} is known to have been living in {nameOfYear(year)}.</p><Action onClick={onAllEras} tone="quiet" line>All eras</Action></>
            : <><p className="type-lead">No place by that name.</p><Action href={`/search?q=${encodeURIComponent(asked)}`} arrow="right" tone="accent">Search everything for “{asked}”</Action></>}
        </div>
      )}
      {/* Hundreds of names. Whoever has searched for one sees it at once, everybody else asks for them. */}
      {asked
        ? shown.length > 0 && <Index places={shown} chosen={chosen} />
        : (
          <Disclosure title={`All ${places.length} places by name`}>
            <div className={styles.all}>
              <p className="type-small quiet"><OnTheMap places={places} /></p>
              <Index places={places} chosen={chosen} />
            </div>
          </Disclosure>
        )}
      <p className="type-small quiet">Positions are approximate, and a year says who was living then, not where. Map after Bharatlas, LGD_States, 2024 (CC0 / CC BY 4.0).</p>
      <p className="unseen" aria-live="polite">{asked && `${shown.length} found`}</p>
    </section>
  );
});

/** It leads to the page of the place. Where that has nothing to read yet, it shows the place on the map. */
const PlacePrint = memo(function PlacePrint({ place: { slug, title, region, ground, picture, href, more, pin }, chosen, onShow }: { place: AtlasPlace; chosen: boolean; onShow: Props["onShow"] }) {
  const answer = more || !pin ? { action: "Visit", href } : { action: "On the map", onChoose: () => onShow(slug) };
  return <Print title={title} over={region} ground={ground} picture={picture} sizes="(width < 720px) 44vw, 16rem" chosen={chosen} {...answer} />;
});

const Index = memo(function Index({ places, chosen }: Pick<Props, "places" | "chosen">) {
  const letters = groupBy(places.toSorted((one, other) => one.title.localeCompare(other.title)), ({ title }) => title.normalize("NFD").charAt(0).toUpperCase());
  return (
    <dl className={styles.index}>
      {[...letters].map(([letter, names]) => (
        <div key={letter}>
          <dt className="type-title">{letter}</dt>
          <dd>{names.map((place) => <Name key={place.slug} place={place} chosen={place.slug === chosen} />)}</dd>
        </div>
      ))}
    </dl>
  );
});

const Name = memo(function Name({ place: { title, region, href, pin, saints }, chosen }: { place: AtlasPlace; chosen: boolean }) {
  return (
    <PageLink href={href} className={clsx(styles.name, chosen && styles.chosen)}>
      {pin && <i className={styles.dot} />}
      <span>
        {title}{region && <span className={styles.beside}>, {region}</span>}
        {/* How many saints it has, in brackets. A small raised number would look like the sign of a footnote. */}
        {saints.length > 1 && <span className={styles.beside}>&nbsp;({saints.length}<span className="unseen"> saints</span>)</span>}
      </span>
    </PageLink>
  );
});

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
