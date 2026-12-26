"use client";

import type { ReactNode } from "react";
import { IconButton } from "@/components/actions/icon-button";
import { SectionHead } from "@/components/type/section-head";
import styles from "./rail.module.css";
import { useRail } from "./use-rail";

type Props = {
  title: string;
  /** Below a long text (<SectionHead>). */
  quiet?: boolean;
  id?: string;
  /** One element for each thing on the rail. They decide themselves how wide they are. */
  children: ReactNode[];
};

/** A shelf that runs on beyond the edge of the screen. It has a beginning and an end, and scrolls like everything else on the device. */
export function Rail({ title, quiet, id, children }: Props) {
  const { rail, ends, move, fits } = useRail<HTMLUListElement>();
  return (
    <section className={styles.shelf} aria-label={title.replaceAll("*", "")}>
      <SectionHead title={title} quiet={quiet} id={id}>
        <span className={styles.arrows} hidden={fits}>
          <IconButton ring icon="arrow-left" label="Back" disabled={ends.start} onClick={() => move(-1)} />
          <IconButton ring icon="arrow-right" label="Further" disabled={ends.end} onClick={() => move(1)} />
        </span>
      </SectionHead>
      {/* Pictures alone cannot be reached with a keyboard, so the rail itself can. */}
      <ul ref={rail} className={styles.rail} tabIndex={fits ? undefined : 0}>{children.map((child, index) => <li key={index}>{child}</li>)}</ul>
    </section>
  );
}
