import Link from "next/link";
import { Icon } from "@/components/icon";
import { choices } from "@/lib/design/choices";
import { SiteNav } from "./site-nav";
import styles from "./site-header.module.css";

/** Stays above every page. All five ways in are always visible, on a phone too. */
export function SiteHeader() {
  return (
    <header className={`site-header ${styles.header}`} data-ground={choices.frame}>
      <div className={styles.inside}>
        <Link href="/" className={styles.brand}>Hindu <em>saints</em></Link>
        <SiteNav />
        <div className={`type-action ${styles.tools}`}>
          <Link href="/search" className={styles.tool} aria-label="Search" title="Search"><Icon name="search" /></Link>
          <Link href="/journey" className={styles.tool}><Icon name="bookmark" />My Journey</Link>
        </div>
      </div>
    </header>
  );
}
