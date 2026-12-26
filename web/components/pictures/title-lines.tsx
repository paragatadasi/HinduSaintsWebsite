import { Fragment } from "react";
import type { ArrangedTitle } from "@/lib/design/titles";
import styles from "./sheet.module.css";

/** A title in the lines arrangeTitle() has found for it. */
export const TitleLines = ({ lines }: Pick<ArrangedTitle, "lines">) => lines.map((line, index) => (
  <span key={index} className={styles.line}>
    {line.map(({ text, leans }, part) => <Fragment key={part}>{leans ? <em>{text}</em> : text}{" "}</Fragment>)}
  </span>
));
