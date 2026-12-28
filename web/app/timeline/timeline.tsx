"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Choices } from "@/components/actions/choices";
import { Finder } from "@/components/actions/finder";
import { Bar } from "@/components/frame/bar";
import { useNamedDeck } from "@/components/movement/use-deck";
import { Cover } from "@/components/pictures/cover";
import { Medallion } from "@/components/pictures/medallion";
import { Morph } from "@/components/pictures/morph";
import { Disclosure } from "@/components/reading/disclosure";
import { Lean } from "@/components/type/lean";
import { choices } from "@/lib/design/choices";
import { Centuries, type Century } from "./centuries";
import { mingle } from "./mingle";
import styles from "./timeline.module.css";

/**
 * Everybody in the century of their samadhi. Whoever is under the finger rises from the crowd as a cover, and their page
 * grows out of it. Somebody who was looked for by name, or comes along from the portraits (/timeline#kabir), rises as well.
 */
export function Timeline({ centuries }: { centuries: Century[] }) {
  const router = useRouter();
  const people = useMemo(() => centuries.flatMap((century) => century.people), [centuries]);
  // The first name is empty: at first nobody is looked for, and nobody stands in the address.
  const { index, turnTo } = useNamedDeck(useMemo(() => ["", ...people.map(({ slug }) => slug)], [people]));
  /** Whose cover has risen, and with whom somebody has stayed. */
  const [risen, setRisen] = useState<number>();
  const [reached, setReached] = useState<number>();
  const crowd = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const hand = useRef<ReturnType<typeof mingle>>(undefined);

  const onRise = useEffectEvent((who: number | undefined) => {
    setRisen(who);
    if (who !== undefined && index && who !== index - 1) turnTo(0);
  });
  const onReach = useEffectEvent((who: number) => {
    setReached(who);
    router.prefetch(people[who].href as Route, { kind: "full" });
  });
  const onMeet = useEffectEvent((who: number) => {
    const { href, slug } = people[who];
    router.push(href as Route, { transitionTypes: [slug] });
  });
  useLayoutEffect(() => {
    const off = new AbortController();
    hand.current = mingle({ crowd: crowd.current!, cover: cover.current!, onRise: (who) => onRise(who), onReach: (who) => onReach(who), onMeet: (who) => onMeet(who) }, off.signal);
    return () => off.abort();
  }, []);

  useEffect(() => {
    if (index) hand.current!.present(index - 1);
  }, [index]);

  const saint = risen === undefined ? undefined : people[risen];
  const names = useMemo(() => people.map(({ slug, name, names: others, portrait }) => ({ key: slug, title: name, names: others, picture: <Medallion portrait={portrait} name={name} size="2em" /> })), [people]);
  const find = (slug: string) => {
    const who = people.findIndex((person) => person.slug === slug);
    // In this order: whoever rises next puts away the one who was looked for before.
    hand.current!.find(who);
    turnTo(who + 1);
  };
  return (
    <>
      <Bar>
        <Choices label="Ways to see the saints" options={[{ label: "Portraits", value: index ? `/saints#${people[index - 1].slug}` : "/saints" }, { label: "Timeline", value: "/timeline" }]} chosen="/timeline" />
        <div className={styles.finder}><Finder label="Find a saint" items={names} onChoose={find} /></div>
      </Bar>
      <div className={`page ${styles.view}`}>
        <div className={styles.opening}>
          <h1 className="type-title"><Lean>Through the *centuries*</Lean></h1>
          <p className="type-body quiet">Slide across the faces to see who is there.</p>
        </div>
        <div ref={crowd} className={styles.crowd}>
          <Centuries centuries={centuries} />
          <div ref={cover} className={styles.cover} aria-hidden="true">
            {saint && <Morph key={saint.slug} of="saint" slug={saint.slug}><div inert data-front="true"><Cover saint={saint} inDeck first glimpse={risen === reached || "only"} sizes="(width < 1080px) 9.5rem, 12rem" /></div></Morph>}
          </div>
        </div>
        {choices.journey && <p className="type-body quiet"><em>The saints you meet keep their colours.</em></p>}
        <Disclosure title="How to read the timeline">
          <div className={`type-body ${styles.help}`}>
            <p>Every saint stands here once, in the century of their samadhi, when they left the body. Where no samadhi is recorded they stand among the undated, even if we know when they were born.</p>
            <p>Dates come from the Hindu Saints archive. Approximate dates are marked with “c.”.</p>
            <p>With a keyboard, the arrow keys go from face to face, and Enter opens the page.</p>
          </div>
        </Disclosure>
      </div>
    </>
  );
}
