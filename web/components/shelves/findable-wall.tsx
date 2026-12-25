"use client";

import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { SearchField } from "@/components/actions/search-field";
import { Band } from "@/components/frame/band";
import { SectionHead } from "@/components/type/section-head";
import { find, prepare, type Findable } from "@/lib/library/search";
import styles from "./findable-wall.module.css";

type Props = {
  title: string;
  /** What the field finds: "Search saints". */
  label: string;
  /** Each card with the names it is found by. The cards are made on the server, only the names are compared here. */
  items: Array<Findable & { key: string; card: ReactNode }>;
  wall: "wall" | "wall-posters";
  /** Another way to choose, above the wall: <Choices>, for example. */
  tool?: ReactNode;
  /** When nothing fits: "No saint by that name." */
  none: string;
  id?: string;
  /** Other addresses that lead here, too: "read" and "watch" for the wall of all stories. */
  also?: string[];
};

/** Everybody and everything of one kind, in one wall that can be searched by name, however somebody spells it. */
export function FindableWall({ title, label, items, wall, tool, none, id, also = [] }: Props) {
  const [question, setQuestion] = useState("");
  const asked = useDeferredValue(question.trim());
  const shelf = useMemo(() => prepare(items), [items]);
  const shown = asked ? find(shelf, asked, Infinity) : items;
  return (
    <Band id={id} width={wall === "wall-posters" ? "wide" : "page"}>
      {also.map((other) => <span key={other} id={other} className={styles.mark} />)}
      <SectionHead title={title}>
        <search className={styles.search}><SearchField label={label} value={question} onChange={(event) => setQuestion(event.target.value)} /></search>
      </SectionHead>
      {tool}
      <div className={asked && styles.found}>
        {shown.length
          ? <ul className={wall}>{shown.map(({ key, card }) => <li key={key}>{card}</li>)}</ul>
          : (
            <div className={styles.none}>
              <p className="type-lead">{none}</p>
              <Action href={`/search?q=${encodeURIComponent(asked)}`} arrow="right" tone="accent">Search everything for “{asked}”</Action>
            </div>
          )}
      </div>
      <p className="unseen" aria-live="polite">{asked && `${shown.length} found`}</p>
    </Band>
  );
}
