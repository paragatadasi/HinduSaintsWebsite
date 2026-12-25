import styles from "./life-dates.module.css";

type Props = {
  born?: string;
  samadhi?: string;
  /** What the archive prints when it does not know both: "Samadhi 1918". */
  dates?: string;
};

/** When somebody lived: two dates, and a line for the years between them. */
export function LifeDates({ born, samadhi, dates }: Props) {
  if (!born || !samadhi) return dates ?? (born ? `Born ${born}` : samadhi && `Samadhi ${samadhi}`);
  return (
    <span className={styles.dates}>
      <span><span className="unseen">Born </span>{born}</span>
      <span className={styles.line} />
      <span><span className="unseen">Samadhi </span>{samadhi}</span>
    </span>
  );
}
