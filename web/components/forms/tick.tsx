import { useId, type ComponentProps, type ReactNode } from "react";
import { problemOf, told } from "./field";
import { Problem } from "./problem";
import styles from "./tick.module.css";

type Props = Omit<ComponentProps<"input">, "className" | "type" | "children"> & {
  /** What somebody says yes to. */
  children: ReactNode;
  problem?: string;
};

/** A yes that a form cannot do without. */
export function Tick({ children, problem, ...props }: Props) {
  const id = useId();
  return (
    <div>
      <div className={`type-body ${styles.tick}`}><input {...props} {...told(id, problem)} type="checkbox" /><label htmlFor={id}>{children}</label></div>
      {problem && <Problem id={problemOf(id)}>{problem}</Problem>}
    </div>
  );
}
