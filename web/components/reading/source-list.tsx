"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import styles from "./source-list.module.css";

/** A long list of sources does not make the page longer. It scrolls in its place, and the line below says how many are still to come. One or two are always shown whole. */
export function SourceList({ count, children }: { count: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  /** Nothing while all of them fit. */
  const [below, setBelow] = useState<number>();

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const look = () => setBelow(element.scrollHeight > element.clientHeight + 1 ? stillBelow(element).length : undefined);
    const size = new ResizeObserver(look);
    size.observe(element);
    element.addEventListener("scroll", look, { passive: true });
    return () => {
      size.disconnect();
      element.removeEventListener("scroll", look);
    };
  }, []);

  const goOn = () => {
    const element = box.current!;
    element.scrollTo({ top: stillBelow(element)[0]?.offsetTop ?? 0 });
  };

  const scrolls = below !== undefined;
  return (
    <div className={styles.frame}>
      <div ref={box} className={count > 2 ? styles.box : undefined} data-more={below ? "" : undefined} {...(scrolls && { role: "region", tabIndex: 0, "aria-label": `${count} sources` })}>{children}</div>
      {scrolls && (
        <div className={styles.foot}>
          <span className="type-small quiet">{count} sources</span>
          <Action tone="accent" arrow={below ? "down" : undefined} onClick={goOn}><em>{below ? `${below} more below` : "Back to the first"}</em></Action>
        </div>
      )}
    </div>
  );
}

/** Those that nobody can read yet. */
const stillBelow = (box: HTMLElement) => [...box.querySelectorAll("li")].filter((source) => source.offsetTop + 0.7 * source.offsetHeight > box.scrollTop + box.clientHeight);
