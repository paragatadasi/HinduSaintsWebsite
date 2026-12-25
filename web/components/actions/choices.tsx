import clsx from "clsx";
import styles from "./choices.module.css";
import { PageLink } from "./page-link";

type Option<Value extends string> = { label: string; value: Value };

type Props<Value extends string> = {
  /** What is being chosen, for people who cannot see the row: "Stories to show". */
  label: string;
  options: ReadonlyArray<Option<Value>>;
  chosen: Value;
  /** Without it, each value is an address and the choices are links to other views. */
  onChoose?: (value: Value) => void;
};

/** A few words in a row, one of them chosen: All, Read, Watch. The chosen one leans. */
export function Choices<Value extends string>({ label, options, chosen, onChoose }: Props<Value>) {
  const Row = onChoose ? "fieldset" : "nav";
  return (
    <Row className={styles.choices} aria-label={label}>
      {options.map(({ label: words, value }) => {
        const look = { className: clsx("type-action", styles.choice), "data-words": words };
        return onChoose
          ? <button key={value} type="button" {...look} aria-pressed={value === chosen} onClick={() => onChoose(value)}>{words}</button>
          : <PageLink key={value} {...look} href={value} aria-current={value === chosen ? "page" : undefined}>{words}</PageLink>;
      })}
    </Row>
  );
}
