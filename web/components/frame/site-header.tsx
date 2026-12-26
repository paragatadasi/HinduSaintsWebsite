import { PageLink } from "@/components/actions/page-link";
import { FeedbackButton } from "@/components/feedback/ways";
import { Icon } from "@/components/icon";
import { choices } from "@/lib/design/choices";
import { Mark } from "./mark";
import { SiteNav } from "./site-nav";
import styles from "./site-header.module.css";

/** Stays above every page. All six ways in are always visible, on a phone too. */
export function SiteHeader() {
  return (
    <header className={`site-header ${styles.header}`} data-ground="paper">
      <div className={styles.inside}>
        <PageLink later href="/" className={styles.brand}><Mark className={styles.mark} /><span>Hindu <em>saints</em></span></PageLink>
        <SiteNav />
        <div className={`type-action ${styles.tools}`}>
          <FeedbackButton className={styles.tool} />
          <PageLink later href="/search" className={styles.tool} data-tip="Search" aria-label="Search"><Icon name="search" /></PageLink>
          {choices.journey && <PageLink later href="/journey" className={styles.tool}><Icon name="bookmark" />My Journey</PageLink>}
        </div>
      </div>
    </header>
  );
}
