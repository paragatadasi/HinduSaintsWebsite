import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import type { Essay } from "@/lib/library";
import styles from "./journal-line.module.css";

/** The way from the stories to the Journal: one line, and the pictures of its newest essays like prints in a hand. */
export function JournalLine({ essays }: { essays: Essay[] }) {
  return (
    <PageLink href="/journal" className={styles.line}>
      <span className={styles.fan}>
        {essays.slice(0, 3).map(({ slug, picture }) => <span key={slug} className={styles.print}><Picture of={picture} fill sizes="6rem" decorative /></span>)}
      </span>
      <h2 className="type-title"><Lean>The *Journal*</Lean></h2>
      <span className="type-lead quiet">Essays & reflections</span>
      <span className={`type-action accent ${styles.open}`}>Open the Journal <Icon name="arrow-right" /></span>
    </PageLink>
  );
}
