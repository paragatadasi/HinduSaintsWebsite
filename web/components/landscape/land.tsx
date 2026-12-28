import clsx from "clsx";
import { getImageProps } from "next/image";
import { Picture } from "@/components/pictures/picture";
import type { Layer } from "@/lib/design/landscape";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./land.module.css";

type Props = {
  layer: Pick<Layer, "flag" | "strip" | "torn" | "life" | "door">;
  picture: PictureRecord;
  /** How wide its picture is shown, as in the `sizes` of an <img>. A band is wider than the window. */
  sizes: string;
  /** Where it stands, on a stage that is never measured (doorway.tsx). */
  place?: Parameters<typeof vars>[0];
};

/** The largest wave of a flag still fits on its canvas. */
const CLOTH = { width: 840, height: 420 };
/** The file for its cloth. A picture that says how wide it is gets one for fine screens, with twice as many dots. */
const clothFrom = (src: string) => getImageProps({ src, alt: "", width: 414, height: 207 }).props.src;

/**
 * One cut layer of a landscape: a band of land, a tree, a temple, a flag. It has no place of its own. Whoever sets the stage
 * measures the window, says how wide it is and where it stands (lib/design/landscape.ts), and draws the cloth of a flag.
 */
export function Land({ layer: { flag, strip, torn, life, door }, picture, sizes, place = {} }: Props) {
  return (
    <div className={clsx(styles.layer, strip && !torn && styles.strip, life && styles[life])} style={vars(place)} data-land={picture.src}>
      {door && <span className={styles.door} style={vars({ "--x": door[0], "--y": door[1], "--w": door[2], "--h": door[3] })} />}
      {flag
        ? <><span className={styles.pole} /><canvas className={styles.cloth} {...CLOTH} data-cloth={clothFrom(picture.src)} /></>
        : <Picture of={picture} sizes={sizes} decorative />}
    </div>
  );
}
