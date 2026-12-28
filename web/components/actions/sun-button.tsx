import type { ComponentProps } from "react";
import styles from "./sun-button.module.css";

/** The red sun. There is at most one on a page, and it always leads to somebody the visitor did not look for. */
export function SunButton(props: ComponentProps<"button">) {
  return <button type="button" {...props} className={styles.sun} />;
}
