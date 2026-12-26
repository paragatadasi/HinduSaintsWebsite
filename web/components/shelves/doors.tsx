import clsx from "clsx";
import { PageLink } from "@/components/actions/page-link";
import { Answer } from "@/components/pictures/answer";
import answer from "@/components/pictures/answer.module.css";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import type { Door, Doors as DoorsRecord } from "@/lib/library/records";
import styles from "./doors.module.css";

/** As many as fit beside the large one. */
const MOST = 4;

/** The ways into something that is not a text (lib/library/doors.ts): one painted door that stands large, and the others as a list beside it. */
export function Doors({ of: { first, others }, more }: { of: DoorsRecord; more?: Door }) {
  const list = [...others, ...(more ? [more] : [])].slice(0, MOST);
  return (
    <div className={clsx(styles.doors, !list.length && styles.alone)}>
      <PageLink href={first.href} className={clsx(answer.forward, styles.large, first.high && styles.high)} data-ground={first.ground}>
        <span className={styles.picture}><Picture of={first.picture} fill sizes="(width < 720px) 105vw, 45rem" decorative /></span>
        <span className={styles.words}>
          <span className="type-caps accent">{first.over}</span>
          <strong className={first.high ? "type-chapter" : "type-title"}><Lean>{first.title}</Lean></strong>
          {first.words && <span className="type-action">{first.words}</span>}
        </span>
        <Answer />
      </PageLink>
      {list.length > 0 && (
        <ul className={styles.others}>
          {list.map(({ href, over, title }) => (
            <li key={href}>
              <PageLink href={href} className={styles.door}>
                <span className="type-caps accent">{over}</span>
                <strong className="type-heading"><Lean>{title}</Lean></strong>
              </PageLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
