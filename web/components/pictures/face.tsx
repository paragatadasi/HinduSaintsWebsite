import Image from "next/image";
import { framePicture, type Framing } from "@/lib/design/framing";
import { vars } from "@/lib/design/vars";
import type { Picture, Portrait } from "@/lib/library/schema";
import crop from "./crop.module.css";
import styles from "./face.module.css";

/** Close around the face, because the whole picture is not larger than a thumb. */
const STAMP: Framing = { ratio: 4 / 5, reach: 2.6, eyes: 0.44, sharp: 0 };
/** As wide as it is shown on a phone, in pixels. A few more would double what most of them weigh. */
const WIDE = 40;

/** How large the file of a stamp is. Asked for in the same size again, the browser has it already (<Crop glimpse>). */
export function stampOf(portrait: Picture) {
  const width = Math.ceil(WIDE / framePicture(portrait, STAMP).w);
  return { width, height: Math.round((width * portrait.height) / portrait.width) };
}

/**
 * One face among hundreds, upright and as small as a stamp. It offers the browser two files and not fifteen as <Crop>
 * does, which keeps a page with four hundred of them light. Whoever places it prints it, with --print.
 */
export function Face({ portrait, name }: { portrait?: Portrait; name: string }) {
  if (!portrait) return <span className={styles.letter} aria-hidden="true">{name.replace(/^(?:Sri|Swami|Sant)\s+/i, "").charAt(0)}</span>;
  const { x, y, w, h } = framePicture(portrait, STAMP);
  return (
    <span className={crop.crop} style={vars({ "--ratio": STAMP.ratio, "--x": x, "--y": y, "--w": w, "--h": h })}>
      <Image src={portrait.src} alt="" {...stampOf(portrait)} className={crop.picture} />
    </span>
  );
}
