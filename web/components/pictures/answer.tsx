import styles from "./answer.module.css";

/**
 * The answer of a printed sheet that opens something: a light where the finger is, and a sun that rises at its foot. It lies
 * over the whole sheet and is the last thing in it. The sheet itself comes forward with the class beside this file, and its
 * picture comes closer with `scale: var(--closer)`.
 */
export const Answer = () => <span className={styles.answer} data-light aria-hidden />;
