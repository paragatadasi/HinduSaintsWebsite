import clsx from "clsx";
import { Picture } from "@/components/pictures/picture";
import { lookAt, widthOfSmall } from "@/lib/design/sitting";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./photograph.module.css";

type Props = {
  of?: PictureRecord;
  /** For somebody without a portrait. A lotus stands for them, as on the pond. */
  water: PictureRecord;
};

/** One side of an open page: a photograph, printed in two inks on its paper. It is only toned and cut, never retouched. */
export function Photograph({ of: photograph, water }: Props) {
  if (!photograph) return <span className={styles.side}><Picture of={{ ...water, focus: { x: 0, y: 100 } }} fill sizes="100vw" decorative first /></span>;
  const small = widthOfSmall(photograph);
  const ratio = photograph.width / photograph.height;
  const sizes = `(orientation: portrait) ${Math.round(Math.max(1, ratio) * 100)}vw, ${Math.round(Math.max(1, ratio / 0.8) * 50)}vw`;
  return (
    <span className={clsx(styles.side, small && styles.small)} style={vars({ "--ink": "url(#tone-parchment)", "--most": small && `${small}px` })}>
      <span className={styles.print}><Picture of={{ ...photograph, focus: lookAt(photograph) }} fill sizes={small ? `${small}px` : sizes} first /></span>
    </span>
  );
}
