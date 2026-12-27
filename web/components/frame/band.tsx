import clsx from "clsx";
import type { ReactNode } from "react";
import type { PageGround } from "@/lib/library/schema";
import styles from "./band.module.css";

type Props = {
  children: ReactNode;
  ground?: PageGround;
  /**
   * page     as wide as the text of the site
   * reading  one column of text
   * full     from edge to edge. The content keeps its own distance
   */
  width?: "page" | "reading" | "full";
  /** A line above it. Here a text ends, and what follows is about something else. */
  lined?: boolean;
  /** No air above it, where the part before is not a band, and ends in its own air or in a colour. */
  joined?: boolean;
  /** Names the band for people who jump from part to part, when it has no heading of its own. */
  label?: string;
  id?: string;
};

const WIDTHS = { page: "page", reading: "page-reading", full: undefined };

/** One part of a page. A page is a stack of bands, and the bands alone decide how much air is between its parts. */
export function Band({ children, ground, width = "page", lined, joined, label, id }: Props) {
  return (
    <section id={id} aria-label={label} data-ground={ground} className={clsx(styles.band, lined && styles.lined, joined && styles.joined)}>
      <div className={clsx(styles.inside, WIDTHS[width])}>{children}</div>
    </section>
  );
}
