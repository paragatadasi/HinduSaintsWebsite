"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/actions/button";
import { leaveSheet, Sheet } from "@/components/frame/sheet";
import { Thumb } from "@/components/pictures/thumb";
import { Lean } from "@/components/type/lean";
import { INVITATIONS } from "@/lib/feedback/note";
import type { Line } from "@/lib/library/records";
import styles from "./feedback.module.css";
import { FeedbackForm } from "./form";
import { asked } from "./state";
import { Thanks } from "./thanks";

/** The form beside the page it speaks of. The tools of a page and the footer open it (ways.tsx). It is there once for the whole site. */
export function FeedbackSheet() {
  const letter = asked.use();
  const path = usePathname();

  // The way back in the browser leads to another page. This one is not beside it.
  useEffect(() => () => asked.set(undefined), [path]);

  return <Sheet label={letter?.about ? "Share your feedback" : "Contact us"} open={Boolean(letter)} onClose={() => asked.set(undefined)}>{letter && <Letter about={letter.about} />}</Sheet>;
}

function Letter({ about }: { about?: Line }) {
  const [reference, setReference] = useState<string>();
  if (reference) return <div className={styles.sent}><Thanks reference={reference}><Button onClick={leaveSheet}>{about ? <span>Back to <Lean>{about.title}</Lean></span> : "Close"}</Button></Thanks></div>;
  return (
    <div className={styles.letter}>
      <h2 className="type-title" tabIndex={-1}>{about ? <>Share your <em className="accent">feedback</em></> : <>Contact <em className="accent">us</em></>}</h2>
      <p className={`type-body quiet ${styles.welcome}`}>{about ? INVITATIONS.page : INVITATIONS.anything}</p>
      {about && (
        <div className={styles.about}>
          <span className={styles.picture}><Thumb {...about} /></span>
          <p><span className="type-small quiet">Related page</span><br /><span className="type-name"><Lean>{about.title}</Lean></span></p>
        </div>
      )}
      <FeedbackForm page={about?.href} onSent={setReference} />
    </div>
  );
}
