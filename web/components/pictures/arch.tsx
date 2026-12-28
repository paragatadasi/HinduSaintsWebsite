import type { ReactNode } from "react";
import { PageLink } from "@/components/actions/page-link";
import { Lean } from "@/components/type/lean";
import styles from "./arch.module.css";

type Props = {
  title: string;
  href: string;
  /** Promises exactly what happens: "Walk to eight temples". */
  action: string;
  /** What is seen through it: a print, or a painted scene (components/landscape/doorway.tsx). */
  children: ReactNode;
};

/**
 * The door to an experience. It turns a little to whoever leans (--aside, from −0.5 to 0.5). Arches belong to the theatre on
 * Experiences and stand nowhere else.
 */
export function Arch({ title, href, action, children }: Props) {
  return (
    <PageLink href={href} className={styles.door}>
      <ArchShape>{children}</ArchShape>
      <span className={styles.words}>
        <strong className="type-heading"><Lean>{title}</Lean></strong>{" "}
        <span className={`type-action ${styles.action}`}>{action}</span>
      </span>
    </PageLink>
  );
}

/** The opening itself, standing on its floor, without words and without a way through. */
export const ArchShape = ({ children }: { children: ReactNode }) => <span className={styles.frame}><span className={styles.arch}>{children}</span></span>;
