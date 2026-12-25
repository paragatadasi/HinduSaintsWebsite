import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Lean } from "@/components/type/lean";
import type { Words } from "@/lib/library/schema";
import styles from "./pull-quote.module.css";

/** Something a saint really said, with room around it. Without a source there is no quotation (lib/library/schema.ts). */
export function PullQuote({ words: { text, original, source }, by, children }: { words: Words; by?: string; children?: ReactNode }) {
  return (
    <figure className={styles.quote}>
      <span className={styles.lotus}><Icon name="lotus" /></span>
      <blockquote className="type-heading"><Lean>{text}</Lean></blockquote>
      {original && <p className="type-body quiet"><em>{original}</em></p>}
      <figcaption className="type-small quiet">
        {by && <><em>{by}</em>, </>}
        {source.href ? <a href={source.href} target="_blank" rel="noreferrer" className={styles.source}>{source.title}</a> : source.title}
      </figcaption>
      {children}
    </figure>
  );
}
