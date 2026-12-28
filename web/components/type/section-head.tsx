import type { ReactNode } from "react";
import { Lean } from "./lean";
import styles from "./section-head.module.css";

type Props = {
  title: string;
  /** What stands at the other end of the line: a way to everything, a search field, arrows. */
  children?: ReactNode;
  /** The heading level the outline of the page needs here. It never changes how the title looks. */
  level?: 2 | 3;
  /** A smaller one, for what stands below a long text and must not be louder than its chapters. */
  quiet?: boolean;
  id?: string;
};

/** The name of a section, and at most one tool beside it. */
export function SectionHead({ title, children, level = 2, quiet, id }: Props) {
  const Heading = `h${level}` as const;
  return (
    <div className={styles.head}>
      <Heading id={id} className={quiet ? "type-chapter" : "type-title"}><Lean>{title}</Lean></Heading>
      {children}
    </div>
  );
}
