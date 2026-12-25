import { PageLink } from "@/components/actions/page-link";
import styles from "./locator.module.css";
import type { Spot } from "./projection";
import { SmallIndia } from "./small-india";

/** The way from a place to the map. The small drawing beside the words already says where it lies. */
export function Locator({ slug, spot }: { slug: string; spot: Spot }) {
  return (
    <PageLink href={`/map#${slug}`} className={`type-action ${styles.locator}`}>
      <span className={styles.india}><SmallIndia spot={spot} /></span>
      On the map
    </PageLink>
  );
}
