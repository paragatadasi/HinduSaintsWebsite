import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Entrance } from "@/components/landscape/entrance";
import { Lean } from "@/components/type/lean";
import type { Door, Doors as DoorsRecord } from "@/lib/library/records";
import styles from "./doors.module.css";

/** As many as fit into one row below the landscape. */
const MOST = 4;

/**
 * The ways into something that is not a text (lib/library/doors.ts). The one that belongs most closely to the page is a
 * landscape from edge to edge. All others are quiet links below it, so there is never a second one.
 */
export function Doors({ of: { first, others }, more }: { of: DoorsRecord; more?: Door }) {
  const list = [...others, ...(more ? [more] : [])].slice(0, MOST);
  return (
    <>
      <Entrance of={first} />
      {list.length > 0 && (
        <ul className={`page ${styles.others}`}>
          {list.map(({ href, over, title }) => (
            <li key={href}>
              <PageLink href={href} className={styles.door}>
                <span className="type-caps quiet">{over}</span>
                <span className={`type-name ${styles.title}`}><span><Lean>{title}</Lean></span><Icon name="arrow-right" /></span>
              </PageLink>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
