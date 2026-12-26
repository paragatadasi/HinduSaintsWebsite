import type { ReactNode } from "react";
import type { Chapter } from "@/lib/design/anchors";
import { Outline } from "./outline";
import styles from "./outlined.module.css";

type Props = {
  chapters: Chapter[];
  /** What the chapters are called where they are folded together: "In this essay". */
  title?: string;
  children: ReactNode;
};

/** A long text with its chapters, beside it on a laptop and folded together above it on a phone. With fewer than two, the text stands alone. */
export const Outlined = ({ chapters, title, children }: Props) => (
  <div className={styles.outlined}>
    {chapters.length > 1 && <Outline chapters={chapters} title={title} />}
    <div className={styles.text}>{children}</div>
  </div>
);
