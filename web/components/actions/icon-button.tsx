import clsx from "clsx";
import type { ComponentProps } from "react";
import { Icon, type IconName } from "@/components/icon";
import styles from "./icon-button.module.css";

type Props = Omit<ComponentProps<"button">, "children"> & {
  icon: IconName;
  /** What the button does. Read aloud, and shown when the pointer rests on it. */
  label: string;
  /** A thin circle, for a button that lies on a picture or stands alone. */
  ring?: boolean;
};

/** A button that is only a drawing. Use it where everybody knows the drawing: arrows, close, search. */
export function IconButton({ icon, label, ring, className, ...props }: Props) {
  return (
    <button type="button" aria-label={label} title={label} {...props} className={clsx(styles.button, ring && styles.ring, className)}>
      <Icon name={icon} />
    </button>
  );
}
