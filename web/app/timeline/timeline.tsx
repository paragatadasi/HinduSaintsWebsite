"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Action } from "@/components/actions/action";
import { Choices } from "@/components/actions/choices";
import { Finder } from "@/components/actions/finder";
import { Bar } from "@/components/frame/bar";
import { Chosen } from "@/components/frame/chosen";
import { useNamedDeck } from "@/components/movement/use-deck";
import { Crop } from "@/components/pictures/crop";
import { Medallion } from "@/components/pictures/medallion";
import { Morph } from "@/components/pictures/morph";
import { Disclosure } from "@/components/reading/disclosure";
import { Lean } from "@/components/type/lean";
import type { CenturyRow } from "@/lib/centuries";
import { choices } from "@/lib/design/choices";
import { fillsCover } from "@/lib/design/framing";
import { leaningName } from "@/lib/design/names";
import type { Ground, Portrait } from "@/lib/library/schema";
import { bringIntoView, Centuries } from "./centuries";
import styles from "./timeline.module.css";

export type Person = {
  slug: string;
  name: string;
  href: string;
  ground: Ground;
  portrait?: Portrait;
  dates?: string;
  /** The first words of their account. */
  about?: string;
  place?: { name: string; href: string; onMap: boolean };
  /** Other names they are found by. */
  names: string[];
};

export type Row = Pick<CenturyRow<never>, "century"> & { people: number[] };

/** Everybody in the century they lived in, and beside them whoever was chosen. */
export function Timeline({ people, rows, first }: { people: Person[]; rows: Row[]; first: number }) {
  const deck = useNamedDeck(people.map(({ slug }) => slug), first);
  const { index, turn, turnTo } = deck;
  const { slug, name, href, ground, portrait, dates, about, place } = people[index];
  const centuries = useRef<HTMLOListElement>(null);
  const follow = useRef(false);

  // Whoever chooses with the arrows or by name does not look at the faces. The page shows where this one stands.
  useEffect(() => {
    if (follow.current) bringIntoView(centuries.current!.querySelector('[aria-pressed="true"]')!);
    follow.current = false;
  }, [index]);
  const followed = <Arguments extends unknown[]>(move: (...how: Arguments) => void) => (...how: Arguments) => {
    follow.current = true;
    move(...how);
  };

  // On a phone the numbers of the centuries stop below whoever was chosen, however long that name is.
  const view = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let begin = 0;
    const size = new ResizeObserver(() => {
      const before = begin;
      begin = centuries.current!.getBoundingClientRect().top + scrollY;
      view.current!.style.setProperty("--panel", `${panel.current!.offsetHeight}px`);
      // Where the browser does not do it, this keeps the faces where they are when a long name pushes them down.
      if (before && scrollY > 0 && !CSS.supports("overflow-anchor", "auto")) scrollBy({ top: begin - before, behavior: "instant" });
    });
    size.observe(panel.current!);
    return () => size.disconnect();
  }, []);

  const names = useMemo(() => people.map((person) => ({ key: person.slug, title: person.name, names: person.names, picture: <Medallion portrait={person.portrait} name={person.name} size="2em" /> })), [people]);
  return (
    <>
      <Bar>
        <Choices label="Ways to see the saints" options={[{ label: "Portraits", value: `/saints#${slug}` }, { label: "Timeline", value: "/timeline" }]} chosen="/timeline" />
        <div className={styles.finder}><Finder label="Find a saint" items={names} onChoose={followed((key: string) => turnTo(people.findIndex((person) => person.slug === key)))} /></div>
      </Bar>
      <div ref={view} className={`page beside ${styles.view}`}>
        <h1 className="type-title"><Lean>Through the *centuries*</Lean></h1>
        <div className={styles.lives}>
          <Centuries ref={centuries} rows={rows} people={people} chosen={index} onChoose={turnTo} />
          {choices.journey && <p className="type-body quiet"><em>The saints you meet keep their colours.</em></p>}
          <Disclosure title="How to read the timeline">
            <div className={`type-body ${styles.help}`}>
              <p>A saint may appear in more than one century. A single recorded year places a life in that century alone. Undated lives have their own row.</p>
              <p>Dates come from the Hindu Saints archive. Approximate dates are marked with “c.”.</p>
            </div>
          </Disclosure>
        </div>
        <div ref={panel} className={styles.chosen}>
          <Chosen
            deck={{ ...deck, turn: followed(turn) }}
            one="saint"
            title={leaningName(name)}
            over={dates ?? "No dates recorded"}
            picture={portrait && fillsCover(portrait)
              ? <Morph of="saint" slug={slug}><Crop of={portrait} framing="cover" sizes="(width < 1080px) 8rem, 16rem" print={portrait} decorative /></Morph>
              : <Medallion portrait={portrait} name={name} ground={ground} size="min(100%, var(--size-sun))" />}
            actions={(
              <>
                {about && <p className={`type-body ${styles.about}`}>{about}</p>}
                <Action href={href} tone="accent" line>View profile</Action>
                {place && <Action href={place.href} tone="quiet" line>{place.name}{place.onMap && <span className={styles.where}> on the map</span>}</Action>}
              </>
            )}
          />
        </div>
      </div>
    </>
  );
}
