import type { ReactNode } from "react";
import { Picture } from "@/components/pictures/picture";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./land.module.css";

/** How wide the engraved night is laid out. */
export const DARK = "(width < 1080px) 200vw, 100vw";

/** An engraved night behind the stars. The lives of the Constellation hang in the same one (components/sky/walk.tsx), so whoever walks in from the print stays in it. */
export const Night = ({ of, first }: { of: PictureRecord; first?: boolean }) => <span className={styles.night} data-dark><Picture of={of} fill sizes={DARK} first={first} decorative /></span>;

/** Short cuts of the knife across the sky, as in the printed set. */
export const Cuts = () => <span className={styles.cuts} data-cuts />;

/** The paper itself, over everything. */
export const Grain = () => <span className={styles.grain} />;

/** The sun or the moon: a worn print with its light around it. Its color is `ink`, or --orb. Whoever stands in the sun lies inside of it. */
export const Orb = ({ moon, ink, children }: { moon?: boolean; ink?: string; children?: ReactNode }) => (
  <span className={moon ? styles.moon : styles.sun} data-orb={moon ? "moon" : "sun"} style={ink ? vars({ "--orb": ink }) : undefined}>{children}</span>
);

/** x, y, size, and by how many seconds each is ahead. */
const TWINKLING = [
  [1032, 256.7, 0.7, 0.9], [1257.8, 173.1, 0.8, 1.5], [1266.1, 414.4, 1.1, 2.5], [719.4, 178.3, 0.5, 4.6], [1239.4, 313.3, 1, 2.5], [1545.9, 128.6, 0.7, 0.6],
  [923, 303.6, 0.5, 2.4], [1065.2, 26.8, 0.5, 1.7], [1399.9, 196.3, 0.9, 2.5], [1460.6, 213.1, 1.1, 3.4], [1086.7, 397.7, 1.2, 4.9], [982.8, 162.6, 1, 3],
  [655.8, 170.1, 0.6, 1.4], [1541.5, 408.4, 1.1, 1.2], [1297.4, 216.5, 0.6, 4.5], [997.3, 388.8, 1.1, 5.8], [1120.7, 391.3, 1, 3.2], [873.9, 220.4, 0.7, 1.9],
  [1216.5, 135, 1.1, 3.4], [689.6, 395.1, 1.1, 1], [1218.8, 34.6, 1, 5.5], [989.3, 203.5, 0.9, 2.5], [686.4, 108.4, 0.9, 1], [676.6, 82.2, 1, 5.3]
];

export const STAR = "M0-9Q.6-.6 7 0Q.6 .6 0 9Q-.6 .6-7 0Q-.6-.6 0-9";

/** The part of the sky that an upright window shows, to either side of its middle. */
const UPRIGHT = 0.215;

/** The sky at night. Most stars are one picture, and two dozen of them twinkle. Each of those is a drawing of its own, so the sky is never painted again. */
export function Stars() {
  return (
    <span className={styles.stars} data-stars>
      <span className={styles.twinkling}>
        {TWINKLING.map(([x, y, size, ahead]) => (
          <svg key={`${x} ${y}`} viewBox="-7 -9 14 18" style={vars({ "--x": `${x / 16}%`, "--y": `${y / 7}%`, "--size": size, "--ahead": `${-ahead}s` })} data-side={Math.abs(x / 1600 - 0.5) > UPRIGHT || undefined} aria-hidden><path d={STAR} /></svg>
        ))}
      </span>
    </span>
  );
}
