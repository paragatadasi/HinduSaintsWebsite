import styles from "./draft-mark.module.css";

/** Stays in a corner of every page that is not published yet. Drafts only load in the preview stage (lib/stage.ts). */
export function DraftMark() {
  return <p className={`type-small ${styles.mark}`} data-ground="night">Draft. Not on the live site.</p>;
}
