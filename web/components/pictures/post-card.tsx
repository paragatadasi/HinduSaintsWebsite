"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Action } from "@/components/actions/action";
import { Tool } from "@/components/actions/tool";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import { Answer } from "./answer";
import answer from "./answer.module.css";
import { Picture } from "./picture";
import styles from "./post-card.module.css";
import { SlidesView } from "./slides-view";
import view from "./slides-view.module.css";
import { useOpened } from "./use-opened";

type Props = {
  href: string;
  posted: { at: string; day: string };
  slides: string[];
  /** What was written under it: its first lines, all of it if it goes on, and what was put right later. */
  first: string[];
  told?: string[];
  notes: string[];
};

const COVER = "(width < 720px) 90vw, 22rem";
const pageOf = (src: string): PictureRecord => ({ src, width: 4, height: 5, alt: "", kind: "slide" });

/** A post of ours with its cover and its words. The cover opens all of its pages over the whole screen, and they go back into it. */
export function PostCard({ href, posted, slides, first, told, notes }: Props) {
  const card = useRef<HTMLElement>(null), cover = useRef<HTMLButtonElement>(null);
  const [whole, setWhole] = useState(false);
  const { opened, byKey, open, close } = useOpened(slides[0]);
  const pages = slides.map(pageOf);

  const unfold = () => {
    flushSync(() => setWhole(!whole));
    // The end of a long text is gone, and with it the place where somebody was reading.
    if (whole) card.current!.scrollIntoView({ block: "nearest" });
  };

  return (
    <article ref={card} className={styles.post}>
      <button ref={cover} type="button" className={clsx(styles.cover, view.source, answer.forward)} aria-label={`Open the post of ${posted.day}`} onClick={(event) => open(0, event)}>
        <Picture of={pages[0]} sizes={COVER} fill />
        <Answer />
      </button>
      <div className={styles.words}>
        <p className="type-small quiet"><time dateTime={posted.at}>{posted.day}</time></p>
        <div className={`type-lead ${styles.lines}`}>{(whole && told ? told : first).map((line) => <p key={line}>{line}</p>)}</div>
        {told && <Action tone="quiet" aria-expanded={whole} onClick={unfold}>{whole ? "Show less" : "Read more"}</Action>}
        {notes.map((note) => <p key={note} className="type-small quiet">{note}</p>)}
        <div className={styles.ways}>
          <Action tone="accent" arrow="right" onClick={(event) => open(0, event)}>{slides.length > 1 ? `See all ${slides.length} pages` : "See it larger"}</Action>
          <Tool icon="instagram" name="See the Instagram post" word="Instagram" href={href} />
        </div>
      </div>
      {opened !== undefined && <SlidesView name={slides[0]} label={`The post of ${posted.day}`} slides={pages} start={opened} byKey={byKey} inRow={() => cover.current!} cover={COVER} onClosed={close} />}
    </article>
  );
}
