import { PageLink } from "@/components/actions/page-link";
import { Lean } from "@/components/type/lean";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import { Picture } from "./picture";
import styles from "./arch.module.css";

type Props = {
  title: string;
  href: string;
  picture: PictureRecord;
  /** Promises exactly what happens: "Walk to eight temples". */
  action: string;
  sizes?: string;
};

/** The door to an experience. Arches belong to the theatre on Experiences and stand nowhere else. */
export function Arch({ title, href, picture, action, sizes = "(width < 720px) 85vw, 19rem" }: Props) {
  return (
    <PageLink href={href} className={styles.door}>
      <span className={styles.arch}><Picture of={picture} fill sizes={sizes} first decorative /></span>
      <strong className="type-heading"><Lean>{title}</Lean></strong>
      <span className={`type-action ${styles.action}`}>{action}</span>
    </PageLink>
  );
}
