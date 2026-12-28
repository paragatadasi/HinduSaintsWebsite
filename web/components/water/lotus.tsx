import type { ReactNode } from "react";
import type { Flower, Form, Hue } from "@/lib/design/pond";
import styles from "./lotus.module.css";

/** The painted leaves and flowers of the pond, as pictures. One set is enough for all of them (lilies.tsx). */
export type Lilies = { leaves: ReactNode[]; flowers: Record<Hue, Record<Form, ReactNode>> };

type Props = {
  flower: Pick<Flower, "hue" | "form" | "leaf">;
  lilies: Lilies;
  /** It has left the water, and only its leaf is still there. */
  risen?: boolean;
};

/**
 * A lotus on the water that stands for somebody. It lies in the link that leads to them, and opens when somebody points at it.
 * It is as wide as the place it is given.
 */
export const Lotus = ({ flower: { hue, form, leaf }, lilies: { leaves, flowers }, risen }: Props) => (
  <span className={styles.lotus} data-form={form} data-hue={hue} data-risen={risen || undefined}>
    {leaf !== undefined && <span className={styles.leaf}>{leaves[leaf]}</span>}
    <span className={styles.glow} />
    <span className={styles.flower}>
      {form !== "open" && <span>{flowers[hue][form]}</span>}
      <span className={styles.opened}>{flowers[hue].open}</span>
    </span>
  </span>
);
