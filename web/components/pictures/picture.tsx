import Image from "next/image";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./picture.module.css";

type Props = {
  of: PictureRecord;
  /** How wide it is shown, as in the `sizes` of an <img>. Decides which file a phone loads. */
  sizes: string;
  /** Fills the box it stands in and is cropped around its focus. Without it, the picture keeps its own proportions. */
  fill?: boolean;
  /** In sight as soon as the page opens, so it does not wait for the layout. All others load when they come near. */
  first?: boolean;
  /** When the words beside it already say what it shows. */
  decorative?: boolean;
};

/** Any picture that is not a face. */
export function Picture({ of: { src, width, height, alt, focus }, sizes, fill, first, decorative }: Props) {
  return (
    <Image
      src={src}
      alt={decorative ? "" : alt}
      sizes={sizes}
      loading={first ? "eager" : "lazy"}
      {...(fill ? { fill } : { width, height })}
      className={fill ? styles.fill : styles.whole}
      style={fill && focus ? vars({ "--x": `${focus.x}%`, "--y": `${focus.y}%` }) : undefined}
      data-low={(fill && focus && focus.y > 55) || undefined}
    />
  );
}
