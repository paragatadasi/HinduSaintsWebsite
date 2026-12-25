import type { StaticImageData } from "next/image";
import drawing from "./india.svg";
import styles from "./land.module.css";
import { INDIA, type Frame } from "./projection";

const { src } = drawing as StaticImageData;

/** How far from the coast the lines on the water run, as on an engraved map. The outermost comes first. */
const WATER = [11, 6.5, 3];

type Props = {
  /** The part to show. */
  frame?: Frame;
  /** The shape of a whole state, to be tinted (drawn.ts). */
  state?: string;
};

/**
 * India as on a printed map: the land in a warm tone, the borders of the states, and a coast that echoes on the water.
 * It takes its colours from the ground it lies on. The drawing is one file for all pages, so no page carries it.
 */
export function Land({ frame: { x, y, width, height } = INDIA, state }: Props) {
  return (
    <svg className={styles.land} viewBox={`${x} ${y} ${width} ${height}`} aria-hidden="true">
      {WATER.flatMap((far) => [
        <use key={far} href={`${src}#coast`} className={styles.water} strokeWidth={2 * far + 1} />,
        <use key={`below ${far}`} href={`${src}#coast`} className={styles.below} strokeWidth={2 * far - 1} />
      ])}
      <use href={`${src}#land`} className={styles.ground} />
      {state && <use key={state} href={`${src}#${state}`} className={styles.state} />}
      <use href={`${src}#borders`} className={styles.borders} />
    </svg>
  );
}
