"use client";

import clsx from "clsx";
import { useEffect, useRef } from "react";
import { Crop } from "@/components/pictures/crop";
import { Picture } from "@/components/pictures/picture";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./way.module.css";
import type { DeckState } from "./use-deck";

type Props = {
  deck: DeckState;
  /** What the way is called: "Eight temples of Ganesha". */
  label: string;
  /** `sign` is the few letters that stand with the picture: a number, or a time of day. A picture with a face shows the face. */
  stops: Array<{ key: string; name: string; sign: string; picture: PictureRecord }>;
  /** Shows the names too. Only where there are few of them. */
  named?: boolean;
};

/** A way with its stops: round pictures on a line, the one somebody is at in a ring. A touch leads there. */
export function Way({ deck: { index, turnTo }, label, stops, named }: Props) {
  const way = useRef<HTMLOListElement>(null);

  // On a phone a long way is wider than the screen. The stop somebody is at comes to its middle.
  useEffect(() => {
    const element = way.current;
    const stop = element?.children[index] as HTMLElement | undefined;
    if (element && stop) element.scrollTo({ left: stop.offsetLeft + stop.firstElementChild!.clientWidth / 2 - element.clientWidth / 2 });
  }, [index]);

  return (
    <nav aria-label={label} className={styles.room}>
      <ol ref={way} className={clsx("type-small", styles.way, named && styles.named)}>
        {stops.map(({ key, name, sign, picture }, position) => (
          <li key={key}>
            <button type="button" className={styles.stop} aria-label={named ? undefined : `${sign}: ${name}`} title={named ? undefined : name} aria-current={position === index ? "step" : undefined} onClick={() => turnTo(position)}>
              <span className={styles.picture}>{picture.face ? <Crop of={picture} framing="face" sizes="4.25rem" decorative /> : <Picture of={picture} fill sizes="4.25rem" decorative />}</span>
              <span className={styles.words}>{named ? <><em>{sign}</em> {name}</> : sign}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
