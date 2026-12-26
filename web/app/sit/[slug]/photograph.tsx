import { Picture } from "@/components/pictures/picture";
import { lookAt } from "@/lib/design/sitting";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./photograph.module.css";

/** One side of an open page: a photograph, printed in two inks on its paper. It is only toned and cut, never retouched. */
export function Photograph({ of: photograph }: { of: PictureRecord }) {
  const ratio = photograph.width / photograph.height;
  const sizes = `(orientation: portrait) ${Math.round(Math.max(1, ratio) * 100)}vw, ${Math.round(Math.max(1, ratio / 0.8) * 50)}vw`;
  return <span className={styles.print} style={vars({ "--ink": "url(#tone-parchment)" })}><Picture of={{ ...photograph, focus: lookAt(photograph) }} fill sizes={sizes} first /></span>;
}
