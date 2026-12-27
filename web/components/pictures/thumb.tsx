import clsx from "clsx";
import { Icon } from "@/components/icon";
import type { Line } from "@/lib/library/records";
import { Crop } from "./crop";
import { Picture } from "./picture";
import styles from "./thumb.module.css";

type Props = Pick<Line, "ground" | "picture" | "portrait"> & {
  /** How wide its place is, as in the `sizes` of an <img>. */
  sizes?: string;
  className?: string;
};

/** The small picture of anything in the library, on its own ground. Where there is none, a quiet lotus. As wide as its place. */
export function Thumb({ ground, picture, portrait, sizes = "6rem", className }: Props) {
  return (
    <span className={clsx(styles.thumb, className)} data-ground={ground}>
      {portrait && <Crop of={portrait} framing="cover" sizes={sizes} print={portrait} decorative />}
      {picture && <Picture of={picture} fill sizes={sizes} decorative />}
      {!portrait && !picture && <Icon name="lotus" />}
    </span>
  );
}
