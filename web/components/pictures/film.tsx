"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import type { Film as FilmRecord } from "@/lib/library/records";
import styles from "./film.module.css";

const isRefusal = (reason: unknown) => (reason as Error).name === "NotAllowedError";

/** A tall film. It begins when somebody chooses it, here or on its poster, never by itself, and stops when they leave. */
export function Film({ film: { src, still, captions }, title }: { film: FilmRecord; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  /** The film says so itself. Where a browser refuses, the button stays. */
  const [begun, setBegun] = useState(false);

  const play = async () => {
    const film = video.current!;
    try {
      await film.play();
    } catch (reason) {
      // Somebody who leaves interrupts it, too.
      if (!isRefusal(reason)) return;
      // Safari lets a film begin after the way to its page only without the sound, which the controls bring back.
      film.muted = true;
      try {
        await film.play();
      } catch (again) {
        if (isRefusal(again)) film.muted = false;
        return;
      }
    }
    // The address asks for it once. Whoever comes back finds the film as they left it.
    if (location.hash === "#watch") history.replaceState(history.state, "", location.pathname);
  };

  useLayoutEffect(() => {
    const film = video.current!;
    if (location.hash === "#watch") void play();
    // A page people have left stays in memory for a while, and would keep playing there.
    return () => film.pause();
  }, []);

  return (
    <div id="watch" className={styles.film} data-ground="night">
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- a film without words has no captions, and one with words is not published without them */}
      <video ref={video} src={src} poster={still.src} controls={begun} playsInline preload="none" aria-label={title} tabIndex={begun ? undefined : -1} onPlay={() => setBegun(true)}>
        {captions && <track kind="captions" src={captions} srcLang="en" label="English" default />}
      </video>
      {!begun && (
        <button type="button" className={styles.cover} aria-label={`Play ${title}`} onClick={() => { void play(); video.current?.focus(); }}>
          <span className={styles.play}><Icon name="play" /></span>
        </button>
      )}
    </div>
  );
}
