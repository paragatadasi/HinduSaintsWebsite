"use client";

import { useId, useMemo, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { find, prepare, type Findable } from "@/lib/library/search";
import styles from "./finder.module.css";
import { SearchField } from "./search-field";

type Props = {
  /** What it finds: "Find a face". */
  label: string;
  /** `picture` stands beside the name: a small <Medallion>. */
  items: Array<Findable & { key: string; picture?: ReactNode }>;
  onChoose: (key: string) => void;
};

/** How many names it offers. Whoever wants another one writes another letter. */
const MOST = 7;

/**
 * Finds one of many by name and brings it forward: a face in the sky, a saint on the timeline, a place on the map. It is
 * also the way for everybody who cannot point at a picture. To look through everything there is <FindableWall>.
 */
export function Finder({ label, items, onChoose }: Props) {
  const id = useId();
  const [question, setQuestion] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const shelf = useMemo(() => prepare(items), [items]);
  const found = open ? find(shelf, question, MOST) : [];

  const choose = (key: string) => {
    onChoose(key);
    setQuestion("");
    setOpen(false);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (by && found.length) {
      event.preventDefault();
      setAt((at + by + found.length) % found.length);
    }
    if (event.key === "Enter" && found[at]) {
      event.preventDefault();
      choose(found[at].key);
    }
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setQuestion("");
      setOpen(false);
    }
  };

  // A <datalist> looks different everywhere and has no room for faces.
  /* oxlint-disable jsx-a11y/prefer-tag-over-role */
  return (
    <search className={styles.finder} onBlur={({ relatedTarget, currentTarget }: FocusEvent) => currentTarget.contains(relatedTarget) || setOpen(false)}>
      <SearchField
        label={label}
        value={question}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={found.length > 0}
        aria-controls={`${id}-names`}
        aria-activedescendant={found[at] && `${id}-${at}`}
        onChange={(event) => {
          setQuestion(event.target.value);
          setOpen(true);
          setAt(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <div id={`${id}-names`} role="listbox" aria-label={label} className={styles.names} data-ground="paper" hidden={!open || !question.trim()}>
        {found.map(({ key, title, picture }, index) => (
          <button key={key} id={`${id}-${index}`} type="button" role="option" tabIndex={-1} aria-selected={index === at} className={`type-action ${styles.name}`} onPointerDown={(event) => event.preventDefault()} onClick={() => choose(key)}>
            {picture}{title}
          </button>
        ))}
        {!found.length && <p className={`type-small quiet ${styles.none}`}>Nobody by that name here.</p>}
      </div>
    </search>
  );
}
