import type { ComponentProps } from "react";
import { Icon } from "@/components/icon";
import styles from "./search-field.module.css";

type Props = Omit<ComponentProps<"input">, "type" | "aria-label" | "placeholder"> & {
  /** Says what can be found here: "Search saints". */
  label: string;
};

/** A line to write a name on. It fills the width it is given. */
export function SearchField({ label, ...props }: Props) {
  return (
    <label className={`type-action ${styles.field}`}>
      <Icon name="search" />
      <span className="unseen">{label}</span>
      <input type="search" placeholder={label} autoComplete="off" spellCheck={false} {...props} className={styles.input} />
    </label>
  );
}
