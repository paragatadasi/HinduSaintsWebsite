import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./tip.module.css";

type Props = {
  children: ReactNode;
  /** Ends where the button ends, for one at the end of a line. */
  end?: boolean;
  /** Something that just happened, such as "Link copied". It is always there, before the buttons, and empty until then. So it is also read aloud. */
  news?: boolean;
};

/**
 * What a button does that is only a drawing. It lies below it as soon as somebody points at it, or comes to it with the keyboard.
 * It stands in the button, and the button has its name in `aria-label`.
 */
export const Tip = ({ children, end, news }: Props) =>
  <span className={clsx(styles.tip, end && styles.end, news && styles.news)} {...(news ? { role: "status" } : { "aria-hidden": true })}>{children}</span>;
