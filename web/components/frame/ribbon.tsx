"use client";

import type { Route } from "next";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { Icon, type IconName } from "@/components/icon";
import styles from "./ribbon.module.css";

export type RibbonPart = {
  /** The last part of its address, or null for the page itself. */
  segment: string | null;
  label: string;
  icon: IconName;
};

/**
 * The parts of a profile, each at an address of its own. The ribbon stays below the header while people read. Only
 * parts that have something in them are offered, and with a single one there is no ribbon.
 */
export function Ribbon({ base, label, parts }: { base: string; label: string; parts: RibbonPart[] }) {
  const here = useSelectedLayoutSegment();
  const start = useRef<HTMLDivElement>(null);
  const chosen = useRef(false);

  // The opening stays where it is. Only somebody who is deep in one part is brought to the beginning of the next.
  useLayoutEffect(() => {
    if (!chosen.current) return;
    chosen.current = false;
    const ribbon = start.current!.nextElementSibling!;
    const below = start.current!.getBoundingClientRect().top - Number.parseFloat(getComputedStyle(ribbon).top);
    if (below < 0) scrollBy({ top: below, behavior: "instant" });
  }, [here]);

  if (parts.length < 2) return null;
  return (
    <>
      <div ref={start} />
      <nav aria-label={label} className={styles.ribbon} data-ribbon>
        <ul className={`type-action ${styles.parts}`}>
          {parts.map(({ segment, label: part, icon }) => (
            <li key={part}>
              <Link href={(segment ? `${base}/${segment}` : base) as Route} scroll={false} className={styles.part} aria-current={segment === here ? "page" : undefined} onClick={() => (chosen.current = true)}>
                <Icon name={icon} />{part}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
