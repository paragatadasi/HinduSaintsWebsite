import styles from "./life-dates.module.css";

type Props = {
  /** As the archive has them: "18 February 1836, Kamarpukur", "c. 1480", "15th century". */
  born?: string;
  samadhi?: string;
};

/** When somebody lived: two dates, and a line for the years between them. Where only one is known, it says which. */
export function LifeDates({ born, samadhi }: Props) {
  if (!born || !samadhi) return born ? `Born ${born}` : samadhi && `Samadhi ${samadhi}`;
  // Of some lives only the century is known.
  if (born === samadhi) return born;
  return (
    <span className={styles.dates}>
      <span><span className="unseen">Born </span>{born}</span>
      <span className={styles.until}><span className="unseen">Samadhi </span>{samadhi}</span>
    </span>
  );
}
