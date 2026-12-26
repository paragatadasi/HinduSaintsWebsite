import type { ReactNode } from "react";
import { Lean } from "./lean";
import styles from "./page-opening.module.css";

type Props = {
  title: string;
  /** Whose story it is, how long it takes: a few words above the title. */
  over?: ReactNode;
  lead?: string;
  /** What to do first. */
  children?: ReactNode;
};

/** The centred opening of a page that is introduced by words alone. */
export function PageOpening({ title, over, lead, children }: Props) {
  return (
    <header className={styles.opening}>
      {over && <p className="type-caps quiet">{over}</p>}
      <h1 className="type-display"><Lean>{title}</Lean></h1>
      {lead && <p className={`type-body quiet ${styles.lead}`}><Lean>{lead}</Lean></p>}
      {children}
    </header>
  );
}
