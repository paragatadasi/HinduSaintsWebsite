import clsx from "clsx";
import type { ReactNode } from "react";
import type { Ground } from "@/lib/library/schema";
import styles from "./band.module.css";

type Props = {
  children: ReactNode;
  ground?: Ground | "sand";
  /**
   * page     as wide as the text of the site
   * wide     for rows that want to run on
   * reading  one column of text
   * full     from edge to edge. The content keeps its own distance
   */
  width?: "page" | "wide" | "reading" | "full";
  /** Names the band for people who jump from part to part, when it has no heading of its own. */
  label?: string;
  id?: string;
};

const WIDTHS = { page: "page", wide: "page-wide", reading: "page-reading", full: undefined };

/** One part of a page. A page is a stack of bands, and the bands alone decide how much air is between its parts. */
export function Band({ children, ground, width = "page", label, id }: Props) {
  return (
    <section id={id} aria-label={label} data-ground={ground} className={styles.band}>
      <div className={clsx(styles.inside, WIDTHS[width])}>{children}</div>
    </section>
  );
}
