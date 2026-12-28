"use client";

import clsx from "clsx";
import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { vars } from "@/lib/design/vars";
import type { Film as FilmRecord } from "@/lib/library/records";
import styles from "./film.module.css";

type Props = {
  film: FilmRecord;
  title: string;
  /**
   * On a phone it takes the whole screen: at first below the header, with its still from edge to edge, and over the header
   * as soon as it plays. It is the first thing on its page, which leaves the sides of the screen to it, keeps it in place
   * while the text goes by, and lays the title on the still, below the sign.
   */
  fills?: boolean;
};

/** The sign that something can be played. */
export const PlaySign = () => <span className={styles.play}><Icon name="play" /></span>;

const isRefusal = (reason: unknown) => (reason as Error).name === "NotAllowedError";

/** A film. It begins when somebody chooses it, here or on its poster, never by itself, and stops when they leave. */
export function Film({ film: { src, still, captions }, title, fills }: Props) {
  const frame = useRef<HTMLDivElement>(null);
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

  // From now on it is as high as the screen, and the page goes to where it begins.
  useLayoutEffect(() => {
    if (!begun || !fills || !matchMedia("(width < 720px)").matches) return;
    const fill = () => scrollTo({ top: frame.current!.closest("main")!.getBoundingClientRect().top + scrollY, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    fill();
    // A browser that is still loading the page goes to the top of it once more when it is ready.
    let later: ReturnType<typeof setTimeout>;
    const again = () => (later = setTimeout(fill, 60));
    if (document.readyState !== "complete") addEventListener("load", again, { once: true });
    return () => {
      removeEventListener("load", again);
      clearTimeout(later);
    };
  }, [begun, fills]);

  return (
    <div ref={frame} className={clsx(styles.film, fills && styles.fills)} data-ground="night" data-begun={begun || undefined} data-tall={still.width / still.height < 0.6 || undefined} style={vars({ "--ratio": still.width / still.height, "--still": `url("${still.src}")` })}>
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- a film without words has no captions, and one with words is not published without them */}
      <video ref={video} src={src} poster={still.src} controls={begun} playsInline preload="none" aria-label={title} tabIndex={begun ? undefined : -1} onPlay={() => setBegun(true)}>
        {captions && <track kind="captions" src={captions} srcLang="en" label="English" default />}
      </video>
      {!begun && (
        <button type="button" className={styles.cover} aria-label={`Play ${title}`} onClick={() => { void play(); video.current?.focus({ preventScroll: true }); }}>
          <PlaySign />
        </button>
      )}
    </div>
  );
}
