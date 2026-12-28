import type { ComponentProps } from "react";
import styles from "./problem.module.css";

/** One sentence about what went wrong and what helps. It stands where that is, never at the other end of the page. */
export function Problem({ children, ...props }: Omit<ComponentProps<"p">, "className">) {
  return <p {...props} className={`type-small ${styles.problem}`}>{children}</p>;
}
