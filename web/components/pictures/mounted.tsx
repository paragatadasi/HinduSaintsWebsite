import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import { Morph } from "./morph";
import styles from "./mounted.module.css";
import { Picture } from "./picture";

/**
 * A small print as the picture of an opening. It lies on the ground with a paper edge, as it is pinned to the map, and
 * is hardly larger than its file, so it stays sharp. A picture with enough pixels fills the opening instead. A <Print>
 * that leads to this page grows into it.
 */
export function Mounted({ of, slug }: { of: PictureRecord; slug: string }) {
  return (
    <div className={styles.mounted} style={vars({ "--shape": of.width / of.height })} data-low>
      <Morph of="print" slug={slug}>
        <div className={styles.sheet} data-ground="paper"><Picture of={of} sizes="(width < 720px) 60vw, 21rem" first /></div>
      </Morph>
    </div>
  );
}
