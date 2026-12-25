"use client";

import type { Route } from "next";
import { useEffect, useMemo, useState } from "react";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { Cover, type CoverSaint } from "@/components/pictures/cover";
import { Entry } from "@/components/pictures/entry";
import { Morph } from "@/components/pictures/morph";
import { LineShelf } from "@/components/shelves/shelf";
import { Empty } from "@/components/states/empty";
import { Lean } from "@/components/type/lean";
import { SectionHead } from "@/components/type/section-head";
import { crossingsOf, type Web } from "@/lib/crossings";
import { journeyNow, type Journey } from "@/lib/journey";
import type { Line, Picture } from "@/lib/library/records";
import { Crossings } from "./crossings";
import styles from "./journey.module.css";

export type Person = CoverSaint & { slug: string; shortName: string };
export type Walk = { slug: string; href: Route; title: string; stops: Array<{ slug: string; title: string; number?: number; picture: Picture }> };

type Props = {
  people: Record<string, Person>;
  lines: Record<string, Line>;
  web: Web;
  walks: Walk[];
  /** Where a journey begins that has not begun. */
  begin?: Line;
};

/** Everything a visit leaves behind, in the order somebody would look for it. */
export function Trail({ people, lines, web, walks, begin }: Props) {
  // As it was when somebody came here. What they let go of now stays in sight, so that they can take it back.
  const [journey, setJourney] = useState<Journey>();
  // oxlint-disable-next-line react/set-state-in-effect -- asked once for each visit, also when the page comes back from memory
  useEffect(() => { setJourney(journeyNow()); }, []);
  const crossings = useMemo(() => (journey ? crossingsOf(journey, web) : []), [journey, web]);
  if (!journey) return <div className={styles.waiting} />;

  const { kept, paused } = journey;
  const met = journey.met.flatMap((slug) => people[slug] ?? []);
  const read = journey.read.flatMap((href) => lines[href] ?? []);
  const walking = walks.flatMap(({ slug, href, title, stops }): Line[] => {
    const stop = stops.find((one) => one.slug === paused[slug]);
    const last = stops.findLast(({ number }) => number)?.number;
    return stop?.number ? [{ href: `${href}#${stop.slug}` as Route, title: stop.title, over: `${title.replaceAll("*", "")} · ${stop.number} / ${last}`, ground: "parchment", picture: stop.picture }] : [];
  });

  if (!kept.length && !met.length && !read.length && !walking.length) {
    return (
      <Band width="reading">
        <Empty title="It begins *with one*">
          {begin
            ? <><p>Begin with a story. Choose any paragraph to save its words.</p><Action href={begin.href} arrow="right" tone="accent"><Lean>{begin.title}</Lean></Action></>
            : <><p>Meet somebody you have never heard of.</p><Action href="/encounter" arrow="right" tone="accent">Encounter a saint</Action></>}
        </Empty>
      </Band>
    );
  }
  return (
    <>
      {crossings.length > 0 && <Crossings crossings={crossings} people={people} lines={lines} />}
      <LineShelf title="Still *on the way*" lines={walking} />
      {kept.length > 0 && (
        <Band>
          <SectionHead title="What you *saved*" />
          <ul className={styles.kept}>
            {kept.map((item) => (
              <li key={item.href + item.words}>
                <PageLink href={item.href} className={styles.saved}>
                  {item.words && <Saved words={item.words} />}
                  <span className={item.words ? "type-action accent" : "type-name"}><Lean>{item.title}</Lean></span>
                  <span className="type-small quiet">{item.kind}</span>
                </PageLink>
                <Save bare item={item} />
              </li>
            ))}
          </ul>
        </Band>
      )}
      {met.length > 0 && (
        <Band>
          <SectionHead title="People you have *met*" />
          <ul className="wall">{met.map((person) => <li key={person.slug}><Morph of="saint" slug={person.slug}><Cover saint={person} /></Morph></li>)}</ul>
        </Band>
      )}
      <LineShelf title="What you *read*" lines={read} />
      {crossings.length === 0 && <Next journey={journey} people={people} lines={lines} web={web} />}
    </>
  );
}

/** Words that bring no marks of their own get them here. The source of a quotation stands below. */
function Saved({ words }: { words: string }) {
  const [said, ...source] = words.split("\n");
  return (
    <blockquote className="type-lead">
      <p>{/["“”]/.test(said) ? said : `“${said}”`}</p>
      {source.length > 0 && <footer className="type-small quiet">{source.join(" ")}</footer>}
    </blockquote>
  );
}

/** No paths cross yet. One step from the last encounter, and they might. */
function Next({ journey: { met, read }, people, lines, web }: { journey: Journey } & Pick<Props, "people" | "lines" | "web">) {
  const last = met.find((slug) => people[slug]);
  const story = web.readings.find(({ href, saints }) => !read.includes(href) && (last ? saints.includes(last) : false));
  const relation = web.relations.find(({ between }) => last && between.includes(last) && between.some((slug) => !met.includes(slug) && people[slug]?.href));
  const other = relation && people[relation.between.find((slug) => slug !== last)!];
  const person = other ?? people[web.readings.find(({ href }) => href === read[0])?.saints.find((slug) => !met.includes(slug) && people[slug]?.href) ?? ""];
  const line = story ? lines[story.href] : person?.href ? { href: person.href as Route, title: person.name, over: "Saint", ground: person.ground, portrait: person.portrait } : undefined;
  if (!line) return null;
  return (
    <Band>
      <SectionHead title={last ? `Another path *from ${people[last].shortName}*` : "Somebody *you read about*"} />
      <div className="row"><Entry {...line} /></div>
    </Band>
  );
}
