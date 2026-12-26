"use client";

import { useEffectEvent, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./rising.module.css";

type Props = {
  /** Where it lay in the window. */
  from: DOMRect;
  name: string;
  onThere: () => void;
  /** The flower. */
  children: ReactNode;
};

/**
 * A flower leaves the water, opens where the photograph will be, and gives its light to the next page (app/sit/). It crosses
 * the whole window with its header, so it hangs on the body.
 */
export function Rising({ from, name, onThere, children }: Props) {
  const flower = useRef<HTMLSpanElement>(null);
  const arrive = useEffectEvent(onThere);

  useLayoutEffect(() => {
    const to = flower.current!.getBoundingClientRect();
    const [x, y] = [from.left + from.width / 2 - to.left - to.width / 2, from.top + from.height / 2 - to.top - to.height / 2];
    const crossing = flower.current!.animate(
      [{ translate: `${x}px ${y}px`, scale: from.width / to.width }, { translate: "0 0", scale: 1, opacity: 1, offset: 0.62 }, { translate: "0 0", scale: 1.16, opacity: 0.55 }],
      { duration: 1650, easing: "ease-in-out", fill: "forwards" }
    );
    crossing.finished.then(() => arrive(), () => {});
    return () => crossing.cancel();
  }, [from]);

  return createPortal(
    <div className={styles.rising} data-ground="paper" aria-hidden>
      <div className={styles.place}><span ref={flower} className={styles.flower}>{children}</span></div>
      <strong className={`type-title ${styles.name}`}>{name}</strong>
    </div>,
    document.body
  );
}
