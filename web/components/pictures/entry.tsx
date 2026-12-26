import { PageLink } from "@/components/actions/page-link";
import { Lean } from "@/components/type/lean";
import type { Line } from "@/lib/library/records";
import answer from "./answer.module.css";
import styles from "./entry.module.css";
import { Thumb } from "./thumb";

/** One line of further reading: a small picture, what it is, and its name. For lists that must not outshine the text above. */
export function Entry({ title, href, over, ground, picture, portrait }: Line) {
  return (
    <PageLink href={href} className={styles.entry}>
      <Thumb ground={ground} picture={picture} portrait={portrait} className={answer.forward} />
      <span className={styles.words}>
        <span className="type-caps quiet">{over}</span>
        <strong className="type-name"><Lean>{title}</Lean></strong>
      </span>
    </PageLink>
  );
}
