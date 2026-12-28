import type { Route } from "next";
import { useId, type ComponentProps, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { Chosen } from "@/components/frame/chosen";
import { Credit } from "@/components/pictures/credit";
import { Medallion } from "@/components/pictures/medallion";
import { leaningName } from "@/lib/design/names";
import type { Circle, RelationKind } from "@/lib/library/records";
import { onward, wayBetween, type Ties } from "./network";
import styles from "./panel.module.css";
import type { Face } from "./sky";
import { Thread } from "./thread";
import { bondWith, inBrief, KINDS, MEANT, recordedAs } from "./words";

/** Somebody there is something to say about. */
export type Told = Face & {
  /** Absent for somebody who has no page. */
  href?: Route;
  /** The small line above the name: dates, or a place. */
  over?: string;
  /** Who this is, in a sentence or two. */
  about?: string;
};

type WaysProps = Pick<ComponentProps<typeof Action>, "tone"> & {
  /** Absent where somebody has not gone anywhere yet. */
  onBack?: () => void;
  onKey: () => void;
  onSurprise: () => void;
};

/** The ways back and on, whoever is in the sky. */
export const Ways = ({ tone, onBack, onKey, onSurprise }: WaysProps) => (
  <>
    <Action arrow="left" tone={tone} disabled={!onBack} onClick={onBack}>Back</Action>
    <Action tone={tone} onClick={onKey}>How to read the web</Action>
    <Action tone={tone} onClick={onSurprise}>Surprise me</Action>
  </>
);

/** What stands beside the sky: the words, and always at the same place the ways back and on. Where there is a bar above the sky, a wide screen has them there. */
export function Panel({ children, bar, ...ways }: WaysProps & { children: ReactNode; bar: boolean }) {
  return (
    <div className={styles.panel}>
      {children}
      <div className={styles.foot} data-bar={bar || undefined}><Ways tone="accent" {...ways} /></div>
    </div>
  );
}

/** While nobody is in the middle: how many they are, and how they belong together. */
export function AllLives({ lives, threads, circles, onList }: { lives: number; threads: number; circles: number; onList: () => void }) {
  return (
    <Chosen title={`${lives} lives, *${threads} threads*`} over={<span className={styles.over}>All lives</span>} actions={<Action tone="accent" line onClick={onList}>All {circles} circles</Action>}>
      <p className="type-body">Some met only once. Some were family, or teacher and devotee. Some lived centuries apart and still belong together.</p>
      <p className="type-name accent"><em>Choose a portrait to enter its circle.</em></p>
    </Chosen>
  );
}

/** What the lines, the rings and the sizes mean, the small faces around a circle, and the stars where all lives can be seen at once. */
export function HowToRead({ circles, stars }: { circles: boolean; stars: boolean }) {
  return (
    <div className={styles.key}>
      <p>Choose a portrait to bring it into the middle, where the red sun is. Faces grow smaller with every step between two lives.</p>
      <ul className={styles.lines}>
        {(Object.keys(KINDS) as RelationKind[]).map((kind) => <li key={kind}><Thread kind={kind} /><span>{KINDS[kind]}{MEANT[kind] && <span className="type-small quiet">{MEANT[kind]}</span>}</span></li>)}
      </ul>
      <p>Where nothing connects two lives directly, the words beside the sky tell the shortest way between them.</p>
      {circles && <p>In a circle of lives, its own people stand in focus. The small faces at the edge do not belong to it, but are connected with somebody who does.</p>}
      {stars && <p>While all lives are seen at once, every star is one of them. The faces stand each for a circle.</p>}
      <p className="quiet">Where somebody stands, and how large, says nothing about their greatness.</p>
    </div>
  );
}

type Props = {
  person: Told;
  /** Somebody is on this person's profile already. */
  home?: boolean;
  /** Whom somebody came from. */
  before?: Told;
  /** The circle somebody is in. */
  circle?: Circle;
  /** Who this is, for as long as there is no account of a relation. */
  opening?: string;
  ties: Ties;
  known: Map<string, Told>;
  /** Back to whom somebody came from. */
  onBefore: () => void;
  /** To somebody on the way, together with whoever is one stop before them. */
  onStop: (slug: string, before: string) => void;
  /** On a saint's page, for whoever has gone further than one step: back to that saint. */
  homeward?: { name: string; onGo: () => void };
  onChoose: (slug: string) => void;
  onList: () => void;
};

/** So many faces lead on from here at once. Everybody is on the list. */
const MOST = 3;

/**
 * What connects these two? Beside the sky, in words: the kind of relation, the account, and where it comes from. Where
 * nothing connects them directly, the way that leads over others. And always who is next.
 */
export function OneLife({ person, home, before, circle, opening, ties, known, onBefore, onStop, homeward, onChoose, onList }: Props) {
  const near = [...ties.get(person.slug)!.keys()];
  const way = before && wayBetween(ties, before.slug, person.slug);
  // Whoever has only one connection has it told at once.
  const other = known.get(way?.length === 2 ? way[0] : !before && near.length === 1 ? near[0] : "");
  const relation = other && ties.get(other.slug)!.get(person.slug)!;
  // A circle that was just entered has words of its own.
  const entered = before ? undefined : circle;
  const next = onward(ties, person.slug, before?.slug, circle?.saints).slice(0, MOST);

  return (
    <div className={styles.told}>
      <Chosen
        title={entered?.title ?? leaningName(person.label)}
        over={
          <span className={styles.over}>
            {before && <Action arrow="left" tone="accent" onClick={onBefore}><span className="unseen">Back to </span>{before.label}</Action>}
            {before && relation && <Thread kind={relation.kind} />}
            {!before && (entered ? `${entered.saints.length} lives` : person.over)}
          </span>
        }
        actions={
          <>
            {person.href && !home && <Action href={person.href} tone="accent" line>Meet {person.label}</Action>}
            {homeward && <Action tone="accent" line onClick={homeward.onGo}>Return to {homeward.name}</Action>}
          </>
        }
      >
        {entered?.note && <p className="type-body">{entered.note}</p>}
        {way && way.length > 2 && <Way way={way} ties={ties} known={known} onBefore={onBefore} onStop={onStop} />}
        {before && !way && <p className="type-name accent"><em>No thread is known that leads here from {before.label}.</em></p>}
        {!entered && relation && (
          <>
            <p className="type-name accent"><em>{bondWith(relation, person.slug, other.label)}</em></p>
            {relation.account ? <p className="type-body">{relation.account}</p> : <p className="type-small quiet">{recordedAs(relation, person.slug)}</p>}
            {relation.source && <p className={`type-small ${styles.source}`}>{relation.source.href ? <Action href={relation.source.href} tone="quiet">{relation.source.title}</Action> : relation.source.title}</p>}
          </>
        )}
        {!entered && !relation?.account && !(way && way.length > 2) && opening && <p className="type-body">{opening}</p>}
        {(entered || (!before && !relation)) && <p className="type-name accent"><em>Choose a portrait to follow the thread.</em></p>}
        {!entered && person.portrait?.credit && <p className="type-small quiet">Portrait: <Credit of={person.portrait} /></p>}
      </Chosen>
      {next.length > 0 && (
        <ul className={`type-small ${styles.next}`} aria-label={`From ${person.label} to`}>
          {next.map((slug) => {
            const { label, portrait } = known.get(slug)!;
            return <li key={slug}><button type="button" className={styles.face} onClick={() => onChoose(slug)}><Medallion portrait={portrait} name={label} ground="night" size="3em" />{label}</button></li>;
          })}
          {near.length > next.length && <li><span className={styles.all}><Action onClick={onList}>All {near.length}<span className="unseen"> connections</span></Action></span></li>}
        </ul>
      )}
    </div>
  );
}

/** The shortest way from one life to another that it is not connected with. Between two faces stand a few words about what connects them. */
function Way({ way, ties, known, onBefore, onStop }: Pick<Props, "ties" | "known" | "onBefore" | "onStop"> & { way: string[] }) {
  const title = useId();
  return (
    <div className={styles.passage}>
      <p id={title} className="type-name accent"><em>The way from {known.get(way[0])!.label}</em></p>
      <ol className={styles.way} aria-labelledby={title}>
        {way.map((slug, index) => {
          const { label, portrait } = known.get(slug)!;
          const next = way[index + 1];
          const who = <><Medallion portrait={portrait} name={label} ground="night" size="var(--stop)" seen="3rem" /><span className="type-name">{label}</span></>;
          return (
            <li key={slug}>
              {next ? <button type="button" className={styles.stop} onClick={() => (index ? onStop(slug, way[index - 1]) : onBefore())}>{who}</button> : <span className={styles.stop}>{who}</span>}
              {next && <p className="type-small">{inBrief(ties.get(slug)!.get(next)!)}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
