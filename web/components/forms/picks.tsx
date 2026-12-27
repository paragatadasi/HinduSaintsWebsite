import styles from "./picks.module.css";

type Props = {
  /** The question: "What would you like to share?" */
  question: string;
  name: string;
  options: Array<{ value: string; label: string }>;
  /** The one that is picked before anybody has touched them. */
  first: string;
};

/** One of a few, inside a form. To see something else on a page at once there is <Choices>. */
export function Picks({ question, name, options, first }: Props) {
  return (
    <fieldset className="type-action">
      <legend>{question}</legend>
      <div className={styles.all}>
        {options.map(({ value, label }) => <label key={value} className={styles.pick}><input type="radio" name={name} value={value} defaultChecked={value === first} /><span>{label}</span></label>)}
      </div>
    </fieldset>
  );
}
