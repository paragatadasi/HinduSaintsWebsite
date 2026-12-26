"use client";

import { useEffect, type ComponentProps } from "react";
import { useRail } from "@/components/movement/use-rail";
import { Choices } from "./choices";
import styles from "./choices-line.module.css";
import { IconButton } from "./icon-button";

/** <Choices> where there may be many: they stay in one line that moves sideways, and the chosen one comes to its middle. */
export function ChoicesLine<Value extends string>(props: ComponentProps<typeof Choices<Value>>) {
  const { rail, ends, move, fits } = useRail<HTMLDivElement>();

  useEffect(() => {
    const line = rail.current!;
    const choice = line.querySelector<HTMLElement>("[aria-pressed=true], [aria-current]");
    line.scrollTo({ left: choice ? choice.offsetLeft + choice.offsetWidth / 2 - line.clientWidth / 2 : 0 });
  }, [rail, props.chosen]);

  return (
    <div className={styles.line} data-fits={fits || undefined}>
      <span className={styles.arrow}><IconButton icon="arrow-left" label="Back" disabled={ends.start} onClick={() => move(-1)} /></span>
      <div ref={rail} className={styles.rail} data-start={ends.start || undefined} data-end={ends.end || undefined}><Choices {...props} /></div>
      <span className={styles.arrow}><IconButton icon="arrow-right" label="Further" disabled={ends.end} onClick={() => move(1)} /></span>
    </div>
  );
}
