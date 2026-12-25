import type { ReactNode } from "react";
import { Lean } from "@/components/type/lean";
import { widestWord } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Ground } from "@/lib/library/schema";
import styles from "./hero.module.css";

type Props = {
  title: string;
  ground: Ground;
  /** <Crop framing="opening"> for a person, <Picture fill> for everything else. It sinks into the ground beside the words. */
  picture?: ReactNode;
  /** When somebody lived, or what this belongs to. */
  over?: ReactNode;
  lead?: string;
  /** One word for each, and where it leads: Place, Tradition. */
  facts?: Array<{ label: string; value: ReactNode }>;
  /** What to do first. */
  children?: ReactNode;
};

/** The opening of a record: a saint, a place, a tradition, a collection. One composition for all of them. */
export function Hero({ title, ground, picture, over, lead, facts = [], children }: Props) {
  return (
    <header className={styles.hero} data-ground={ground}>
      {picture && <div className={styles.picture}>{picture}</div>}
      <div className={`page ${styles.words}`}>
        {over && <p className={`type-body ${styles.over}`}>{over}</p>}
        <h1 className={`type-display ${styles.title}`}><span style={vars({ "--widest": widestWord(title) })}><Lean>{title}</Lean></span></h1>
        {lead && <p className="type-body"><Lean>{lead}</Lean></p>}
        {facts.length > 0 && (
          <dl className={styles.facts}>
            {facts.map(({ label, value }) => <div key={label}><dt className="type-small">{label}</dt><dd className="type-action">{value}</dd></div>)}
          </dl>
        )}
        {children && <div className={styles.actions}>{children}</div>}
      </div>
    </header>
  );
}
