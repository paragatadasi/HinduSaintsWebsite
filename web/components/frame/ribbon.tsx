"use client";

import type { Route } from "next";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { Icon, type IconName } from "@/components/icon";
import styles from "./ribbon.module.css";

export type RibbonPart = {
  /** The last part of its address, or null for the page itself. */
  segment: string | null;
  label: string;
  icon: IconName;
};

type Props = {
  base: string;
  label: string;
  parts: RibbonPart[];
  /** Words for the way back to the first part, at the end of every other one. */
  back: string;
  /** The part that is open. */
  children: ReactNode;
};

/**
 * The parts of a profile, each at an address of its own. The ribbon stays below the header while people read. Only
 * parts that have something in them are offered, and with a single one there is no ribbon.
 */
export function Ribbon({ base, label, parts, back, children }: Props) {
  const here = useSelectedLayoutSegment();
  const start = useRef<HTMLDivElement>(null);
  const chosen = useRef(false);
  /** How far somebody had read in a part when they chose another. */
  const read = useRef(new Map<string | null, number>());

  /** How far it is until the ribbon stands below the header. Less than nothing for whoever is further down already. */
  const toStart = () => start.current!.getBoundingClientRect().top - Number.parseFloat(getComputedStyle(start.current!.nextElementSibling!).top);

  // A part that was chosen begins right below the ribbon. Whoever comes back to one finds the line they left it at.
  useLayoutEffect(() => {
    if (!chosen.current) return;
    chosen.current = false;
    scrollBy({ top: toStart() + (read.current.get(here) ?? 0), behavior: "instant" });
  }, [here]);

  const choose = (segment: string | null) => {
    if (segment === here) {
      scrollBy({ top: toStart() });
      return;
    }
    read.current.set(here, Math.max(0, -toStart()));
    chosen.current = true;
  };

  if (parts.length < 2) return children;
  return (
    <>
      <div ref={start} />
      <nav aria-label={label} className={styles.ribbon} data-ribbon>
        <ul className={`type-action ${styles.parts}`}>
          {parts.map(({ segment, label: part, icon }) => (
            <li key={part}>
              <Link href={(segment ? `${base}/${segment}` : base) as Route} scroll={false} className={styles.part} aria-current={segment === here ? "page" : undefined} onNavigate={() => choose(segment)}>
                <Icon name={icon} />{part}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
      {here && <p className={styles.back}><Action href={base} scroll={false} onNavigate={() => choose(null)} arrow="left" tone="accent">{back}</Action></p>}
    </>
  );
}
