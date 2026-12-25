import type { ReactNode } from "react";
import { isElsewhere, OutLink } from "./out-link";
import { PageLink } from "./page-link";
import styles from "./text-link.module.css";

/** A link inside a sentence. Words that stand for themselves and do something are an <Action>. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return isElsewhere(href)
    // The joiner keeps the arrow beside the last word.
    ? <OutLink href={href} className={styles.link}>{children}{"\u2060"}</OutLink>
    : <PageLink href={href} className={styles.link}>{children}</PageLink>;
}
