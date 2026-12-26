import clsx from "clsx";
import { Icon } from "@/components/icon";
import type { Line } from "@/lib/library/records";
import { Crop } from "./crop";
import { Picture } from "./picture";
import styles from "./thumb.module.css";

/** The small picture of anything in the library, on its own ground. Where there is none, a quiet lotus. As wide as its place. */
export function Thumb({ ground, picture, portrait, className }: Pick<Line, "ground" | "picture" | "portrait"> & { className?: string }) {
  return (
    <span className={clsx(styles.thumb, className)} data-ground={ground}>
      {portrait && <Crop of={portrait} framing="cover" sizes="6rem" print={portrait} decorative />}
      {picture && <Picture of={picture} fill sizes="6rem" decorative />}
      {!portrait && !picture && <Icon name="lotus" />}
    </span>
  );
}
