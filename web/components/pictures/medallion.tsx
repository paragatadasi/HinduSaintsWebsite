import { vars } from "@/lib/design/vars";
import type { Ground, Portrait } from "@/lib/library/schema";
import { Crop } from "./crop";
import styles from "./medallion.module.css";

type Props = {
  /** Without a portrait the first letter of the name stands in for the face. */
  portrait?: Portrait;
  name: string;
  ground?: Ground;
  /** The diameter: a token from styles/tokens.css, in em, or a part of the space around it. */
  size?: string;
  /** How wide that is on the screen, as in the `sizes` of an <img>. Only a part of the space around it does not say so itself. */
  seen?: string;
  /** Prints everybody in the ink of their cover. Off where a face should be seen as it was photographed. */
  printed?: boolean;
};

/** How wide a face of this size gets (styles/tokens.css). A part of the space around it can be wider. */
const WIDTHS: Record<string, string> = { "var(--size-medallion)": "4.25rem", "var(--size-thumb)": "6rem", "var(--size-sun)": "7.25rem" };
const widthOf = (size: string) => WIDTHS[size] ?? (/^[\d.]+em$/.test(size) ? size.replace("em", "rem") : "11rem");

/** A round face. It stands for a person in a sentence, a circle of people, or on the water. */
export function Medallion({ portrait, name, ground = portrait?.ground ?? "parchment", size = "var(--size-medallion)", seen = widthOf(size), printed }: Props) {
  return (
    <span className={styles.medallion} data-ground={ground} style={vars({ "--size": size })}>
      {portrait
        ? <Crop of={portrait} framing="face" sizes={seen} print={printed ? { ground, toned: portrait.toned } : undefined} round decorative />
        : <span className={styles.letter} aria-hidden="true">{name.replace(/^(?:Sri|Swami|Sant)\s+/i, "").charAt(0)}</span>}
    </span>
  );
}
