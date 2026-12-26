import type { ReactElement, ReactNode } from "react";
import styles from "./introduced.module.css";

/** One or two covers or prints with their first words (<Introduction>), where a wall would be nearly empty. */
export const Introduced = ({ children }: { children: ReactElement[] }) => <ul className={styles.introduced}>{children.map((child) => <li key={child.key}>{child}</li>)}</ul>;

/** The sheet, what it says at the beginning, and the way to the rest. */
export function Introduction({ sheet, words, action }: { sheet: ReactElement; words?: ReactElement; action?: ReactNode }) {
  return (
    <div className={styles.introduction}>
      <div className={styles.sheet}>{sheet}</div>
      <div className={styles.words}>
        {words && <p className="type-body">{words}</p>}
        {action}
      </div>
    </div>
  );
}
