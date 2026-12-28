import type { ReactNode } from "react";
import { TextLink } from "@/components/actions/text-link";
import { Icon } from "@/components/icon";
import { Lean } from "@/components/type/lean";
import type { Words } from "@/lib/library/schema";
import styles from "./pull-quote.module.css";

/** Something a saint really said, with room around it. The content always knows where it comes from (lib/library/schema.ts). */
export function PullQuote({ words: { text, original, source }, by, children }: { words: Words; by?: string; children?: ReactNode }) {
  return (
    <figure className={styles.quote}>
      <span className={styles.lotus}><Icon name="lotus" /></span>
      <blockquote className="type-heading"><Lean>{text}</Lean></blockquote>
      {original && <p className="type-body quiet"><em>{original}</em></p>}
      {(by || source) && (
        <figcaption className="type-small quiet">
          {by && <em>{by}</em>}{by && source && ", "}
          {source && (source.href ? <TextLink href={source.href}>{source.title}</TextLink> : source.title)}
        </figcaption>
      )}
      {children}
    </figure>
  );
}
