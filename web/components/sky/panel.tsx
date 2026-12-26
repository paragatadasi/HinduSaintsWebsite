import type { Route } from "next";
import { Action } from "@/components/actions/action";
import { Chosen } from "@/components/frame/chosen";
import { Credit } from "@/components/pictures/credit";
import { Disclosure } from "@/components/reading/disclosure";
import { leaningName } from "@/lib/design/names";
import type { Circle, RelationKind } from "@/lib/library/records";
import { wayBetween, type Ties } from "./network";
import styles from "./panel.module.css";
import type { Face } from "./sky";
import { Thread } from "./thread";
import { bondWith, KINDS, listed, recordedAs } from "./words";

/** Somebody there is something to say about. */
export type Told = Face & {
  /** Absent for somebody who has no page. */
  href?: Route;
  /** The small line above the name: dates, or a place. */
  over?: string;
  /** Who this is, in a sentence or two. */
  about?: string;
};

type Props = {
  person: Told;
  /** Somebody is on this person's profile already. */
  home?: boolean;
  /** Whom somebody came from. */
  before?: Told;
  /** A circle that was just entered. */
  circle?: Circle;
  /** Who this is, for as long as there is no account of a relation. */
  opening?: string;
  ties: Ties;
  known: Map<string, Told>;
  onBack: () => void;
  onSurprise: () => void;
  onList: () => void;
};

/** What connects these two? Beside the sky, in words: the kind of relation, the account, and where it comes from. */
export function Panel({ person, home, before, circle, opening, ties, known, onBack, onSurprise, onList }: Props) {
  const near = [...ties.get(person.slug)!.keys()];
  // No way leads to somebody in another web.
  const way = before && wayBetween(ties, before.slug, person.slug);
  // Whoever has only one connection has it told at once.
  const other = known.get(way ? way.at(-2)! : near.length === 1 ? near[0] : "");
  const relation = other && ties.get(other.slug)!.get(person.slug)!;

  return (
    <div className={styles.panel}>
      <Chosen
        title={circle?.title ?? leaningName(person.label)}
        over={
          <span className={styles.over}>
            {before && <Action arrow="left" tone="accent" onClick={onBack}><span className="unseen">Back to </span>{before.label}</Action>}
            {way?.length === 2 && <Thread kind={relation!.kind} />}
            {!before && (circle ? `${circle.saints.length} lives` : person.over)}
          </span>
        }
        actions={
          <>
            {person.href && !home && <Action href={person.href} arrow="right" tone="accent">Meet {person.label}</Action>}
            {near.length > 1 && <Action arrow="down" onClick={onList}>All {near.length} connections</Action>}
          </>
        }
      >
        {circle?.note && <p className="type-body">{circle.note}</p>}
        {way && way.length > 2 && <p className="type-small quiet">The thread from {before!.label} leads through {listed(way.slice(1, -1).map((slug) => known.get(slug)!.label))}.</p>}
        {!circle && relation && (
          <>
            <p className="type-name accent"><em>{bondWith(relation, person.slug, other.label)}</em></p>
            {relation.account ? <p className="type-body">{relation.account}</p> : <p className="type-small quiet">{recordedAs(relation, person.slug)}</p>}
            {relation.source && <p className={`type-small ${styles.source}`}>{relation.source.href ? <Action href={relation.source.href} tone="quiet">{relation.source.title}</Action> : relation.source.title}</p>}
          </>
        )}
        {!circle && !relation?.account && opening && <p className="type-body">{opening}</p>}
        {(circle || !relation) && <p className="type-name accent"><em>Choose a portrait to follow the thread.</em></p>}
        {!circle && person.portrait?.credit && <p className="type-small quiet">Portrait: <Credit of={person.portrait} /></p>}
      </Chosen>
      <div className={styles.foot}>
        <Action tone="quiet" onClick={onSurprise}>Surprise me</Action>
        <Disclosure title="How to read the web">
          <ul className={`type-small ${styles.key}`}>{(Object.keys(KINDS) as RelationKind[]).map((kind) => <li key={kind}><Thread kind={kind} />{KINDS[kind]}</li>)}</ul>
          <p className="type-small quiet">Faces grow smaller with every step between two lives. How near somebody stands says nothing about their greatness.</p>
        </Disclosure>
      </div>
    </div>
  );
}
