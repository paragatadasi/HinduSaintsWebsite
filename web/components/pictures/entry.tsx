import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Lean } from "@/components/type/lean";
import type { Line } from "@/lib/library/records";
import answer from "./answer.module.css";
import { Crop } from "./crop";
import { Picture } from "./picture";
import styles from "./entry.module.css";

/** One line of further reading: a small picture, what it is, and its name. For lists that must not outshine the text above. */
export function Entry({ title, href, over, ground, picture, portrait }: Line) {
  return (
    <PageLink href={href} className={styles.entry}>
      <span className={`${answer.forward} ${styles.picture}`} data-ground={ground}>
        {portrait && <Crop of={portrait} framing="cover" sizes="6rem" print={portrait} decorative />}
        {picture && <Picture of={picture} fill sizes="6rem" decorative />}
        {!portrait && !picture && <Icon name="lotus" />}
      </span>
      <span className={styles.words}>
        <span className="type-caps quiet">{over}</span>
        <strong className="type-name"><Lean>{title}</Lean></strong>
      </span>
    </PageLink>
  );
}
