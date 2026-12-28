import { vars } from "@/lib/design/vars";
import styles from "./light.module.css";

/**
 * The red sun behind whoever is in focus, and a dial drawn over it. Everybody has one, so that it can go out where it was
 * and rise where somebody is chosen. 72 strokes stand around the dial: one circle, cut into that many dashes.
 */
export const Sun = () => (
  <span className={styles.sun} data-light aria-hidden="true">
    <svg viewBox="-100 -100 200 200"><circle r="65.3" strokeWidth="3" /><circle r="74.5" strokeWidth="9" strokeDasharray="0.95 5.5514" /></svg>
  </span>
);

/** What the water makes of its light: slivers that grow wider and further apart towards the shore. Each of the three glimmers at another time. */
const GLINTS = [0, 1, 2].map((turn) =>
  Array.from({ length: 6 }, (_, row) => {
    const wide = (40 + 17 * row) * (0.6 + ((7 * row + 5 * turn) % 6) / 9);
    const x = 100 - wide / 2 + (((5 * row + 3 * turn) % 7) - 3) * 5;
    const across = (part: number) => (wide * part).toFixed(1);
    return `M${x.toFixed(1)} ${6 + 31 * row + 10 * turn}l${across(0.22)}-3 ${across(0.4)} 1 ${across(0.38)} 2.6-${across(0.3)} 3-${across(0.34)} .4Z`;
  }).join("")
);

type WakeProps = {
  /** Where the sun is, on the stage of that sky, and how high the stage is. */
  x: number;
  high: number;
  /** Belongs to the sky of a wide screen, or to the one of a phone. */
  wide: boolean;
  /** One of many. */
  small?: boolean;
  gone?: boolean;
};

/** The light of a sun on the water. It stays below the sun, wherever that goes. */
export function Wake({ x, high, wide, small, gone }: WakeProps) {
  return (
    <span className={styles.wake} data-water="light" data-wide={wide} data-small={small} data-gone={gone || undefined} style={vars({ "--at": x, "--high": high })} aria-hidden="true">
      {GLINTS.map((glint) => <svg key={glint} viewBox="0 0 200 200" preserveAspectRatio="none"><path d={glint} /></svg>)}
    </span>
  );
}
