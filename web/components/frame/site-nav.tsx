"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { PageLink } from "@/components/actions/page-link";
import { SECTIONS } from "./sections";
import styles from "./site-header.module.css";

export function SiteNav() {
  const here = useSelectedLayoutSegment();
  return (
    <nav aria-label="Main" className={`type-action ${styles.nav}`}>
      {SECTIONS.map(({ label, href, holds }) => (
        <PageLink later key={href} href={href} className={styles.way} data-words={label} aria-current={here && holds.includes(here) ? (href === `/${here}` ? "page" : "true") : undefined}>{label}</PageLink>
      ))}
    </nav>
  );
}
