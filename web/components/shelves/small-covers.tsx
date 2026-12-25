import { Cover, type CoverSaint } from "@/components/pictures/cover";
import styles from "./small-covers.module.css";

/** The people of something that was chosen, as small covers beside its name. Many of them run on beyond the edge. */
export function SmallCovers({ saints, label }: { saints: Array<CoverSaint & { slug: string }>; label: string }) {
  if (!saints.length) return null;
  return <ul className={styles.covers} aria-label={label}>{saints.map(({ slug, ...saint }) => <li key={slug}><Cover saint={saint} sizes="9rem" /></li>)}</ul>;
}
