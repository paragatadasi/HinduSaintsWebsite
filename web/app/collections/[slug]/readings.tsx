"use client";

import { useState, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { Icon } from "@/components/icon";
import { Lean } from "@/components/type/lean";
import { SectionHead } from "@/components/type/section-head";
import { plain } from "@/lib/design/titles";
import styles from "./readings.module.css";

type Props = {
  title: string;
  before?: ReactNode;
  readings: Array<{ title: string; minutes: number; text: ReactNode }>;
};

/** The readings of one part, folded, so that somebody sees all of them and chooses. */
export function Readings({ title, before, readings }: Props) {
  const [open, setOpen] = useState(() => readings.map(() => false));
  const all = open.every(Boolean);
  const set = (index: number, now: boolean) => setOpen((states) => states.map((state, other) => (other === index ? now : state)));
  return (
    <>
      <SectionHead title={title}>
        {readings.length > 1 && <Action tone="accent" aria-label={`${all ? "Close all" : "Open all"} of ${plain(title)}`} onClick={() => setOpen(readings.map(() => !all))}>{all ? "Close all" : "Open all"}</Action>}
      </SectionHead>
      {before}
      <div className={styles.readings}>
        {readings.map((reading, index) => (
          <details key={reading.title} open={open[index]} onToggle={(event) => set(index, event.currentTarget.open)}>
            <summary className={styles.title}>
              <h3 className="type-name"><Lean>{reading.title}</Lean></h3>
              <span className="type-small quiet">{reading.minutes} min read</span>
              <Icon name="plus" />
            </summary>
            <div className={styles.text}>{reading.text}</div>
          </details>
        ))}
      </div>
    </>
  );
}
