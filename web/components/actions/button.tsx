import clsx from "clsx";
import type { ComponentProps } from "react";
import { Icon } from "@/components/icon";
import styles from "./button.module.css";

type Props = Omit<ComponentProps<"button">, "className"> & {
  /** For the one thing a form is there for. Two answers of equal weight are both only framed. */
  filled?: boolean;
};

/**
 * Words in a frame: something is decided or sent here. Whatever leads to a page is an <Action>. With `aria-pressed` it is one
 * of two answers, and the one that was given has a tick.
 */
export function Button({ filled, children, ...props }: Props) {
  return (
    <button type="button" {...props} className={clsx("type-action", styles.button, filled && styles.filled)}>
      {props["aria-pressed"] === true && <Icon name="check" />}
      {children}
    </button>
  );
}
