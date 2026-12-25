import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./mounted.module.css";
import { Picture } from "./picture";

/**
 * A small print as the picture of an opening. It lies on the ground with a paper edge, as it is pinned to the map, and
 * is hardly larger than its file, so it stays sharp. A picture with enough pixels fills the opening instead.
 */
export function Mounted({ of }: { of: PictureRecord }) {
  return (
    <div className={styles.mounted} data-low>
      <div className={styles.sheet} data-ground="paper"><Picture of={of} sizes="(width < 720px) 60vw, 21rem" first /></div>
    </div>
  );
}
