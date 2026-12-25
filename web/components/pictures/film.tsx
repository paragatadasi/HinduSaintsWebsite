"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import type { Film as FilmRecord, Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./film.module.css";
import { Picture } from "./picture";

type Props = {
  film: FilmRecord;
  title: string;
  /** What is seen before it plays. */
  poster: PictureRecord;
};

/** A tall film. It begins when somebody chooses it, never by itself, and stops when they leave the page. */
export function Film({ film: { src, captions }, title, poster }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [begun, setBegun] = useState(false);

  // A page people have left stays in memory for a while, and would keep playing there.
  useEffect(() => {
    const element = video.current;
    return () => element?.pause();
  }, []);

  const play = () => {
    setBegun(true);
    // A browser may refuse, and leaving interrupts it. The controls are there by now.
    video.current?.play().catch(() => {});
    video.current?.focus();
  };
  return (
    <div className={styles.film} data-ground="night">
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- a film without words has no captions, and one with words is not published without them */}
      <video ref={video} src={src} controls={begun} playsInline preload="none" aria-label={title} tabIndex={begun ? undefined : -1}>
        {captions && <track kind="captions" src={captions} srcLang="en" label="English" default />}
      </video>
      {!begun && (
        <button type="button" className={styles.cover} aria-label={`Play ${title}`} onClick={play}>
          <Picture of={poster} fill sizes="(width < 720px) 90vw, 30rem" decorative />
          <span className={styles.play}><Icon name="play" /></span>
        </button>
      )}
    </div>
  );
}
