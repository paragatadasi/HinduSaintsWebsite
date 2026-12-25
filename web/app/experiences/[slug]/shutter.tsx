"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./shutter.module.css";

/** Whose shutter has opened since somebody came to this site. */
const opened = new Set<string>();

type Props = {
  pilgrimage: string;
  /** What lies behind the wings: the opening picture. */
  children: ReactNode;
};

/**
 * A printed cloth with a round window. Its four wings open onto the opening picture, and whoever looks through steps
 * into the introduction. It is in front of everything while it opens, and never there again for somebody who comes
 * back. The stylesheet leaves it out for people who asked for less movement.
 */
export function Shutter({ pilgrimage, children }: Props) {
  const [closed, setClosed] = useState(() => !opened.has(pilgrimage));
  // Whoever comes to one of the stops does not come in through the door.
  const inside = useSyncExternalStore(nobody, () => Boolean(location.hash), () => false);
  const id = useId();

  if (!closed || inside) return null;
  return (
    <div
      className={styles.shutter}
      aria-hidden="true"
      onAnimationEnd={({ target, currentTarget }) => {
        if (target !== currentTarget) return;
        opened.add(pilgrimage);
        setClosed(false);
      }}
    >
      <div className={styles.cloth}>
        <svg className={styles.print} data-ground="paper">
          <pattern id={`${id}sprigs`} width="96" height="148" patternUnits="userSpaceOnUse">
            <Sprig x={48} y={42} /><Sprig x={0} y={116} /><Sprig x={96} y={116} />
          </pattern>
          <rect width="100%" height="100%" fill={`url(#${id}sprigs)`} />
        </svg>
        <div className={styles.window}>{children}</div>
        <svg className={styles.frame} viewBox="-160 -160 320 320" data-ground="forest">
          <clipPath id={`${id}opening`}><circle r="146" /></clipPath>
          <g clipPath={`url(#${id}opening)`}>
            <g className={styles.wings}>{[0, 90, 180, 270].map((turn) => <g key={turn} transform={`rotate(${turn})`}><Wing /></g>)}</g>
          </g>
          <circle r="150" className={styles.hem} data-ground="paper" /><circle r="146" className={styles.ring} /><circle r="152" className={styles.edge} />
        </svg>
      </div>
    </div>
  );
}

/** The address is read once. Whatever it says later is about the way, not about the door. */
const nobody = () => () => {};

/** A flowering plant, as a wooden block prints it. */
const Sprig = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g data-ground="forest" className={styles.leaves}>
      <path d="M0 30C1 18 0 6 0-8M0 19C-10 15-17 7-17-4M0 14C10 10 16 3 16-9" />
      <path d="M0 27C-6 18-16 17-23 21C-18 30-8 32 0 27ZM0 24C6 15 15 13 22 16C18 26 8 29 0 24Z" />
    </g>
    <g className={styles.flowers}>
      {[0, 72, 144, 216, 288].map((turn) => <path key={turn} d="M0-14C-6-18-6-27 0-30C6-27 6-18 0-14Z" transform={`rotate(${turn} 0 -14)`} />)}
      <path d="M-17-3C-22-7-21-14-17-18C-13-14-12-7-17-3ZM16-8C11-12 12-19 16-23C20-19 21-12 16-8Z" />
      <circle cy="-14" r="3.2" />
    </g>
  </g>
);

/** A quarter of the window, with a lotus drawn on it in gold. */
const Wing = () => (
  <g className={styles.wing}>
    <path d="M0 0H150A150 150 0 0 1 0 150Z" />
    <g transform="rotate(-45)">
      <path d="M0 48C-22 66-22 98 0 122C22 98 22 66 0 48ZM-6 58C-34 62-48 82-46 106C-28 104-14 96-8 84M6 58C34 62 48 82 46 106C28 104 14 96 8 84" />
      <circle cy="34" r="2.4" />
    </g>
  </g>
);
