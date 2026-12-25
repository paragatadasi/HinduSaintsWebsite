import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import styles from "./disclosure.module.css";

/** Something few people need, one touch away: sources, how to read the timeline, the chapters on a phone. */
export function Disclosure({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className={styles.disclosure} open={open}>
      <summary className={`type-action ${styles.title}`}><Icon name="plus" />{title}</summary>
      <div className={styles.content}>{children}</div>
    </details>
  );
}
