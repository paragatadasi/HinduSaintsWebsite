import { vars } from "@/lib/design/vars";
import type { FloatingLight } from "./floating";
import styles from "./lights.module.css";

/** Small lights that rise over a painted place or the pond (floating.ts). They fill the box they stand in, and nothing in it is touched through them. */
export const Lights = ({ of: lights }: { of: FloatingLight[] }) => (
  <span className={styles.lights} aria-hidden>
    {lights.map(({ x, from, to, size, life, gone, sway }) => (
      <i key={x} style={vars({ "--x": x, "--from": from, "--way": from - to, "--size": size, "--life": life, "--gone": gone, "--sway": sway })} />
    ))}
  </span>
);
