"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { IconButton } from "@/components/actions/icon-button";
import { SectionHead } from "@/components/type/section-head";
import styles from "./rail.module.css";

type Props = {
  title: string;
  id?: string;
  /** One element for each thing on the rail. They decide themselves how wide they are. */
  children: ReactNode[];
};

/** A shelf that runs on beyond the edge. It has a beginning and an end, and scrolls like everything else on the device. */
export function Rail({ title, id, children }: Props) {
  const rail = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useLayoutEffect(() => {
    const element = rail.current;
    if (!element) return;
    const look = () => setEnds({ start: element.scrollLeft < 2, end: element.scrollLeft + element.clientWidth > element.scrollWidth - 2 });
    const size = new ResizeObserver(look);
    size.observe(element);
    element.addEventListener("scroll", look, { passive: true });
    return () => {
      size.disconnect();
      element.removeEventListener("scroll", look);
    };
  }, []);

  const move = (by: number) => rail.current?.scrollBy({ left: by * rail.current.clientWidth * 0.8 });
  return (
    <section className={styles.shelf} aria-label={title.replaceAll("*", "")}>
      <SectionHead title={title} id={id}>
        <span className={styles.arrows} hidden={ends.start && ends.end}>
          <IconButton ring icon="arrow-left" label="Back" disabled={ends.start} onClick={() => move(-1)} />
          <IconButton ring icon="arrow-right" label="Further" disabled={ends.end} onClick={() => move(1)} />
        </span>
      </SectionHead>
      {/* Pictures alone cannot be reached with a keyboard, so the rail itself can. */}
      <ul ref={rail} className={styles.rail} tabIndex={ends.start && ends.end ? undefined : 0}>{children.map((child, index) => <li key={index}>{child}</li>)}</ul>
    </section>
  );
}
