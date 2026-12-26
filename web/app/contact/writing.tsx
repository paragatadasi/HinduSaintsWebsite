"use client";

import { useEffect, useState, type ReactNode } from "react";
import { FeedbackForm } from "@/components/feedback/form";
import { Thanks } from "@/components/feedback/thanks";
import { Band } from "@/components/frame/band";
import styles from "./contact.module.css";

/** The page with its form. When the note has arrived, the sun rises in the place of both. */
export function Writing({ children }: { /** What stands above the form. */ children: ReactNode }) {
  const [reference, setReference] = useState<string>();

  // A page that was left stays in memory. Whoever comes back can write again.
  useEffect(() => () => setReference(undefined), []);

  if (reference) return <div className={styles.sent}><Thanks reference={reference} /></div>;
  const onSent = (given: string) => {
    setReference(given);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return <>{children}<Band width="reading"><FeedbackForm onSent={onSent} /></Band></>;
}
