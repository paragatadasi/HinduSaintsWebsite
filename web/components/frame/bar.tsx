import type { ReactNode } from "react";
import styles from "./bar.module.css";

/** The thin line above a page that can be looked at in more than one way: <Choices> on one side, and one tool on the other. */
export function Bar({ children }: { children: ReactNode }) {
  return <div className={`page ${styles.bar}`}>{children}</div>;
}
