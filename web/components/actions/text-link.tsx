import type { ReactNode } from "react";
import { isElsewhere, OutLink } from "./out-link";
import { PageLink } from "./page-link";
import styles from "./text-link.module.css";

/**
 * A link inside a sentence. Words that stand for themselves and do something are an <Action>. A text may name a dozen people,
 * and most readers go on reading, so no page is fetched ahead for them.
 */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return isElsewhere(href) ? <OutLink href={href} className={styles.link}>{children}</OutLink> : <PageLink href={href} later className={styles.link}>{children}</PageLink>;
}
