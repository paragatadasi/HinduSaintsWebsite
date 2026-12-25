"use client";

import clsx from "clsx";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { isKept, keep, letGo, useJourney, type Kept } from "@/lib/journey";
import styles from "./save.module.css";

/** Saves a page or some words to My Journey, and takes them out again. `bare` shows only the bookmark, for a row of other actions. */
export function Save({ item, bare }: { item: Kept; bare?: boolean }) {
  const kept = isKept(useJourney(), item);
  const [news, setNews] = useState("");
  const label = kept ? "Remove from My Journey" : item.words ? "Save these words" : "Save to My Journey";
  const toggle = () => {
    if (kept) letGo(item);
    else keep(item);
    setNews(kept ? "Removed from My Journey" : "Saved to My Journey");
  };
  return (
    <>
      <button type="button" className={clsx("type-action", styles.save, kept && styles.kept)} aria-label={bare ? label : undefined} title={bare ? label : undefined} onClick={toggle}>
        <Icon name={kept ? "bookmark-filled" : "bookmark"} />
        {!bare && label}
      </button>
      <output className="unseen">{news}</output>
    </>
  );
}
