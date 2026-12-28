import clsx from "clsx";
import type { RelationKind } from "@/lib/library/records";
import styles from "./thread.module.css";

/** One line of the web inside a drawing. Its pattern says what kind of relation it is, so nobody needs to tell colours apart. */
export function Strand({ kind, d }: { kind: RelationKind; d: string }) {
  return (
    <>
      <path d={d} className={clsx(styles.strand, styles[kind])} />
      {kind === "family" && <path d={d} className={styles.between} />}
    </>
  );
}

/** The same line beside words: in "How to read the web", with what is told about two people, and in the list of names. */
export function Thread({ kind }: { kind: RelationKind }) {
  return <svg viewBox="0 0 45 8" className={styles.thread} aria-hidden="true"><Strand kind={kind} d="M0 4H45" /></svg>;
}
