"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { SECTIONS } from "./sections";
import styles from "./site-header.module.css";

export function SiteNav() {
  const here = useSelectedLayoutSegment();
  return (
    <nav aria-label="Main" className={`type-action ${styles.nav}`}>
      {SECTIONS.map(({ label, href, holds }) => (
        <Link key={href} href={href} className={styles.way} data-words={label} aria-current={here && holds.includes(here) ? (href === `/${here}` ? "page" : "true") : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
