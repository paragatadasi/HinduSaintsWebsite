"use client";

import clsx from "clsx";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type UIEvent } from "react";
import { Icon } from "@/components/icon";
import { Way } from "@/components/movement/way";
import type { PageGround, Picture } from "@/lib/library/schema";
import styles from "./panorama.module.css";

export type World = {
  key: string;
  name: string;
  /** The hour its picture shows: "Dusk". */
  time: string;
  /** The same landscape as a small round print. */
  print: Picture;
  ground: PageGround;
  sky?: string;
  /** Its landscape, and its words. */
  panel: ReactNode;
};

/**
 * Worlds side by side in one window. The browser itself scrolls it and lets it come to rest, so a finger and a trackpad
 * work as they do everywhere. The way above only follows the position.
 */
export function Panorama({ worlds }: { worlds: World[] }) {
  const strip = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);
  const count = worlds.length;
  const turnTo = (position: number) => strip.current?.scrollTo({ left: position * strip.current.clientWidth });

  // Somebody who comes back finds the window where it was. Firefox forgets that while the page is hidden.
  const left = useRef(0);
  useLayoutEffect(() => {
    strip.current?.scrollTo({ left: left.current, behavior: "instant" });
  }, []);
  const onScroll = ({ currentTarget: { scrollLeft, clientWidth } }: UIEvent) => {
    left.current = scrollLeft;
    setIndex(Math.round(scrollLeft / clientWidth));
  };

  /** On to the next world, and after the last one to the first. The keyboard goes along, to the same place in it. */
  const turn = (by: number) => {
    const position = (index + by + count) % count;
    const at = document.activeElement;
    turnTo(position);
    if (at && strip.current?.contains(at)) strip.current.children[position].querySelector<HTMLElement>(at.tagName)?.focus({ preventScroll: true });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    turn(by);
  };

  return (
    <div className={styles.panorama}>
      <div className={styles.way}>
        <Way named label="Experiences" deck={{ count, at: index, index, turn, turnTo }} stops={worlds.map(({ key, name, time, print }) => ({ key, name, sign: time, picture: print }))} />
      </div>
      <ol ref={strip} className={styles.strip} onKeyDownCapture={onKeyDown} onScroll={onScroll}>
        {worlds.map(({ key, ground, sky, panel }, position) => {
          const { name } = worlds[(position + 1) % count];
          return (
            <li key={key} className={clsx(styles.world, sky)} data-ground={ground}>
              {panel}
              <button type="button" className={`type-action ${styles.next}`} aria-label={`Next: ${name}`} onClick={() => turn(1)}>
                <span>Next<span className={styles.name}> · {name}</span></span>
                <Icon name="arrow-right" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
