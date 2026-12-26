import clsx from "clsx";
import { Picture } from "@/components/pictures/picture";
import type { Layer } from "@/lib/design/landscape";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./land.module.css";

type Props = {
  layer: Pick<Layer, "flag" | "strip" | "edge" | "life">;
  picture: PictureRecord;
  /** How wide its picture is shown, as in the `sizes` of an <img>. A band is wider than the window. */
  sizes: string;
};

/** The largest wave of a flag still fits on its canvas. */
const CLOTH = { width: 840, height: 420 };

/**
 * One cut layer of a landscape: a band of land, a tree, a temple, a flag. It has no place of its own. Whoever sets the stage
 * measures the window, says how wide it is and where it stands (lib/design/landscape.ts), and draws the cloth of a flag.
 */
export function Land({ layer: { flag, strip, edge, life }, picture, sizes }: Props) {
  return (
    <div className={clsx(styles.layer, strip && styles.strip, edge && styles.edge, life && styles[life])} data-land>
      {flag
        ? <><span className={styles.pole} /><canvas className={styles.cloth} {...CLOTH} data-cloth={picture.src} /></>
        : <Picture of={picture} sizes={sizes} decorative />}
    </div>
  );
}
