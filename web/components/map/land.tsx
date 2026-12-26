import type { StaticImageData } from "next/image";
import drawing from "./india.svg";
import styles from "./land.module.css";
import { INDIA } from "./projection";

const { src } = drawing as StaticImageData;

type Props = {
  /** The shape of a whole state, to be tinted (drawn.ts). */
  state?: string;
};

/**
 * India as a quiet print: the land in a warm tone, and the borders of the states left open in it. Whatever lies on it is
 * louder. It takes its colours from the ground below. The drawing is one file for all pages, so no page carries it.
 */
export function Land({ state }: Props) {
  return (
    <svg className={styles.land} viewBox={`0 0 ${INDIA.width} ${INDIA.height}`} aria-hidden="true">
      <use href={`${src}#land`} className={styles.ground} />
      {state && <use key={state} href={`${src}#${state}`} className={styles.state} />}
      <use href={`${src}#borders`} className={styles.borders} />
    </svg>
  );
}
