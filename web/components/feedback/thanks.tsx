"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { LargeSun } from "@/components/frame/large-sun";
import { isPreview } from "@/lib/stage";
import styles from "./feedback.module.css";

/** The note has arrived. The sun of About rises in the place of the form, and says so. A preview says where the note really is. */
export function Thanks({ reference, children }: { reference: string; /** The way back. */ children?: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);
  return (
    <LargeSun rises>
      <div className={styles.thanks}>
        <h1 ref={title} className="type-display" tabIndex={-1}>Thank <em>you.</em></h1>
        <p className="type-body">{isPreview ? "Your note is kept with this test version. It is not in the inbox of the editorial team." : "Your words have reached our editorial team. We are glad to tend these pages with you."}</p>
        <p className={`type-body ${styles.reference}`}>Reference: {reference}</p>
        {children}
      </div>
    </LargeSun>
  );
}
