import type { StaticImageData } from "next/image";
import drawing from "./india.svg";
import { INDIA, type Frame, type Spot } from "./projection";
import styles from "./small-india.module.css";

const { src } = drawing as StaticImageData;

type Props = {
  /** One place in it. */
  spot?: Spot;
  /** The part that a larger map beside it shows. */
  part?: Frame;
};

/** India as small as a stamp. It says where something lies, and nothing more. */
export function SmallIndia({ spot, part }: Props) {
  return (
    <svg className={styles.india} viewBox={`0 0 ${INDIA.width} ${INDIA.height}`} aria-hidden="true">
      <use href={`${src}#land`} className={styles.land} />
      {part && <rect {...part} vectorEffect="non-scaling-stroke" className={styles.part} />}
      {spot && <circle cx={spot.x} cy={spot.y} r="62" className={styles.spot} />}
    </svg>
  );
}
