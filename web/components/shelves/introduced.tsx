import type { ReactElement } from "react";
import { Band } from "@/components/frame/band";
import { SectionHead } from "@/components/type/section-head";
import styles from "./introduced.module.css";

type Props = {
  /** What they are, for people who jump from part to part: "Saints". */
  label: string;
  /** The same as a heading, where the other parts of the page have one. */
  headed?: boolean;
  children: ReactElement[];
};

/** One or two covers or posters with their first words (<Introduction>), where a shelf would be nearly empty. */
export function Introduced({ label, headed, children }: Props) {
  return (
    <Band label={headed ? undefined : label}>
      {headed && <SectionHead title={`*${label}*`} />}
      <ul className={styles.introduced}>{children.map((child) => <li key={child.key}>{child}</li>)}</ul>
    </Band>
  );
}

/** The sheet, what it says at the beginning, and the way to the rest. */
export function Introduction({ sheet, words, action }: { sheet: ReactElement; words?: ReactElement; action?: ReactElement }) {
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
