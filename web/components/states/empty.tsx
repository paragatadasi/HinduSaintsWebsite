import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Lean } from "@/components/type/lean";
import styles from "./empty.module.css";

type Props = {
  title: string;
  /** What to do now: a sentence, and at least one way on. */
  children: ReactNode;
  level?: 1 | 2 | 3;
};

/** Nothing is here, and that is all right. Says so in one line and offers a way on. */
export function Empty({ title, children, level = 2 }: Props) {
  const Heading = `h${level}` as const;
  return (
    <div className={`type-body ${styles.empty}`}>
      <span className={styles.lotus}><Icon name="lotus" /></span>
      <Heading className={level === 1 ? "type-display" : "type-chapter"}><Lean>{title}</Lean></Heading>
      {children}
    </div>
  );
}
