import clsx from "clsx";
import type { ComponentProps } from "react";
import { Icon } from "@/components/icon";
import styles from "./search-field.module.css";

type Props = Omit<ComponentProps<"input">, "type" | "aria-label" | "placeholder"> & {
  /** Says what can be found here: "Search saints". */
  label: string;
  /** On a phone it is only its sign until somebody writes in it, and lies over the bar around it from then on. */
  tucked?: boolean;
  /** The title of everything below it, on a page that is only for searching. */
  large?: boolean;
};

/** A line to write a name on. It fills the width it is given. */
export function SearchField({ label, tucked, large, ...props }: Props) {
  return (
    <label className={clsx("type-action", styles.field, tucked && styles.tucked, large && styles.large)}>
      {!large && <Icon name="search" />}
      <span className="unseen">{label}</span>
      <input type="search" placeholder={label} autoComplete="off" spellCheck={false} {...props} className={styles.input} />
    </label>
  );
}
