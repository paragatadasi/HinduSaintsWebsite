"use client";

import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { Band } from "@/components/frame/band";
import { DeckControls } from "@/components/movement/deck-controls";
import { useDeck } from "@/components/movement/use-deck";
import { Medallion } from "@/components/pictures/medallion";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import { SectionHead } from "@/components/type/section-head";
import type { Crossing } from "@/lib/crossings";
import type { Line } from "@/lib/library/records";
import styles from "./journey.module.css";
import type { Person } from "./trail";

type Known = { people: Record<string, Person>; lines: Record<string, Line> };

/** Two faces, the thread between them, and what it is made of. */
export function Crossings({ crossings, people, lines }: Known & { crossings: Crossing[] }) {
  const deck = useDeck(crossings.length);
  const { kind, ends, by, accounts } = crossings[deck.index];
  const [person, reading] = by ? [people[by], lines[by]] : [];
  return (
    <Band ground="night">
      <SectionHead title="Where your paths *cross*">{deck.count > 1 && <DeckControls deck={deck} one="crossing" />}</SectionHead>
      <figure className={styles.crossing}>
        <div className={styles.thread}>
          <Knot of={ends[0]} people={people} lines={lines} />
          {by && <Knot of={by} people={people} lines={lines} small />}
          <Knot of={ends[1]} people={people} lines={lines} />
        </div>
        <figcaption className={styles.words}>
          {accounts.map((account) => <p key={account} className="type-lead">{account}</p>)}
          {kind === "relation" && !accounts.length && <p className="type-lead">Their lives are connected.</p>}
          {kind === "reading" && reading && <p className="type-lead">You find both of them in <PageLink href={reading.href} className="accent"><Lean>{reading.title}</Lean></PageLink>.</p>}
          {kind === "readings" && person && <p className="type-lead">{person.shortName} is in both of them.</p>}
          {person?.href && <Action href={person.href} arrow="right" tone="accent">Meet {person.shortName}</Action>}
          {kind === "relation" && <Action href={`/experiences/constellation#${ends[1]}:${ends[0]}`} arrow="right" tone="accent">Follow the thread</Action>}
        </figcaption>
      </figure>
    </Band>
  );
}

/** A face, or the picture of a story, where threads meet. */
function Knot({ of, people, lines, small }: Known & { of: string; small?: boolean }) {
  const [person, reading] = [people[of], lines[of]];
  const words = person ? person.shortName : <Lean>{reading.title}</Lean>;
  const picture = person
    ? <Medallion name={person.name} portrait={person.portrait} ground={person.ground} size="100%" printed />
    : <span className={styles.print}>{reading.picture && <Picture of={reading.picture} fill sizes="10rem" decorative />}</span>;
  const href = person ? person.href : reading.href;
  const inside = <>{picture}<span className="type-name">{words}</span></>;
  return href ? <PageLink href={href} className={styles.knot} data-small={small}>{inside}</PageLink> : <span className={styles.knot} data-small={small}>{inside}</span>;
}
