import { useId, type ComponentProps, type ReactNode } from "react";
import { vars } from "@/lib/design/vars";
import styles from "./field.module.css";
import { Problem } from "./problem";

type Named = {
  label: string;
  optional?: boolean;
  /** What is wrong with what was written. It stands below the field and is read out with it. */
  problem?: string;
};

/** A line to write on, with its name above it. To look for something there is <SearchField>. */
export function Field({ label, optional, problem, ...props }: Named & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  return <Name id={id} label={label} optional={optional} problem={problem}><input {...props} {...told(id, problem)} className={`type-body ${styles.line}`} /></Name>;
}

/** For more than a few words: ruled like a sheet of paper. It grows with what is written, where the browser can do that. */
export function LongField({ label, optional, problem, lines, ...props }: Named & { lines: number } & Omit<ComponentProps<"textarea">, "className" | "rows">) {
  const id = useId();
  return (
    <Name id={id} label={label} optional={optional} problem={problem}>
      <textarea rows={lines} {...props} {...told(id, problem)} className={`type-body ${styles.line} ${styles.ruled}`} style={vars({ "--lines": lines })} />
    </Name>
  );
}

const Name = ({ id, label, optional, problem, children }: Named & { id: string; children: ReactNode }) => (
  <div className={styles.field}>
    <label htmlFor={id} className="type-action">{label}{optional && <> <em className="quiet">optional</em></>}</label>
    {children}
    {problem && <Problem id={problemOf(id)}>{problem}</Problem>}
  </div>
);

/** What a field, or a tick, says about itself when something is wrong with it. */
export const told = (id: string, problem?: string) => (problem ? { id, "aria-invalid": true, "aria-describedby": problemOf(id) } : { id });
export const problemOf = (id: string) => `${id}-problem`;
