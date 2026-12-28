import clsx from "clsx";
import styles from "./draft-mark.module.css";

/** Greets whoever opens a page that is not published yet. Drafts only load in the preview stage (lib/stage.ts). `high` keeps it away from a film, and from the title at the foot of it. */
export function DraftMark({ high }: { high?: boolean }) {
  return <p className={clsx("type-small", styles.mark, high && styles.high)} data-ground="night">Draft. Not on the live site.</p>;
}
