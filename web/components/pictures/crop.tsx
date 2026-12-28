import clsx from "clsx";
import Image from "next/image";
import { endOfFace, FRAMINGS, framePicture } from "@/lib/design/framing";
import { vars } from "@/lib/design/vars";
import { widthsOf } from "@/lib/design/widths";
import type { Ground, Picture } from "@/lib/library/schema";
import styles from "./crop.module.css";
import { stampOf } from "./face";

type Props = {
  of: Picture;
  framing: keyof typeof FRAMINGS;
  /** How wide the crop is shown, as in the `sizes` of an <img>. */
  sizes: string;
  /** The ground it is printed on. `toned` prints a portrait without colour in one ink. Without `print` nothing changes. */
  print?: { ground: Ground; toned: boolean };
  round?: boolean;
  /** In sight as soon as the page opens (<Picture>). */
  first?: boolean;
  /** About to come in sight, though the browser cannot know it: the next card of a deck. */
  soon?: boolean;
  /** Where the page shows the same person as a <Face>: that small file is there at once, until the right one has come. "only" asks for no other yet. */
  glimpse?: boolean | "only";
  decorative?: boolean;
};

/** A person, framed around the face, so everybody meets the visitor at the same height. */
export function Crop({ of: picture, framing, sizes, print, round, first, soon, glimpse, decorative }: Props) {
  const { x, y, w, h } = framePicture(picture, FRAMINGS[framing]);
  const measures = vars({
    "--ratio": FRAMINGS[framing].ratio,
    "--x": x,
    "--y": y,
    "--w": w,
    "--h": h,
    "--print": print && `url(#${print.toned ? "tone" : "ink"}-${print.ground})`
  });
  return (
    <span className={clsx(styles.crop, round && styles.round)} style={measures} data-low={endOfFace(picture, FRAMINGS[framing]) > 0.62 || undefined}>
      {glimpse && <Image src={picture.src} alt="" {...stampOf(picture)} loading="eager" className={styles.picture} />}
      {glimpse !== "only" && (
        <Image
          src={picture.src}
          alt={decorative ? "" : picture.alt}
          width={picture.width}
          height={picture.height}
          sizes={widthsOf(sizes, 1 / w)}
          loading={first || soon ? "eager" : "lazy"}
          fetchPriority={first ? "high" : undefined}
          className={styles.picture}
        />
      )}
    </span>
  );
}
