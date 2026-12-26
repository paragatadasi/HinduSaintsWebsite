import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./large-sun.module.css";

type Props = {
  /** What is said before it. */
  children: ReactNode;
  /** It comes up as soon as it is there. Without this it sets, and nothing moves. */
  rises?: boolean;
};

/**
 * The large red sun in the light of the morning. It sets at the end of About and rises when a letter has arrived. Whoever
 * places it says how large it is and how high it stands: --wide and --high.
 */
export function LargeSun({ children, rises }: Props) {
  return (
    <div className={clsx(styles.sky, rises && styles.rising)} data-ground="dawn">
      <span className={styles.sun} data-ground="sunset" />
      <div className={styles.words} data-ground="sunset">{children}</div>
    </div>
  );
}
