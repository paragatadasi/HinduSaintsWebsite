import { PageLink } from "@/components/actions/page-link";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import type { Reading } from "@/lib/library";
import styles from "./collection-plate.module.css";

/** A week of stories as a wide picture with its name, for the rail of collections. */
export function CollectionPlate({ collection: { slug, href, title, ground, picture }, first }: { collection: Reading; first?: boolean }) {
  return (
    <PageLink href={href} className={styles.plate} data-ground={ground}>
      <Morph of="reading" slug={slug}><Picture of={picture} fill sizes="(width < 720px) 75vw, 25rem" first={first} decorative /></Morph>
      <strong className={`type-name ${styles.name}`}><Lean>{title}</Lean></strong>
    </PageLink>
  );
}
