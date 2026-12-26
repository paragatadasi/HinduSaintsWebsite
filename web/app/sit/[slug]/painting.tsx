"use client";

import clsx from "clsx";
import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import { above, floatingLights } from "@/components/water/floating";
import { Lights } from "@/components/water/lights";
import type { Place } from "@/lib/design/sitting";
import { vars } from "@/lib/design/vars";
import styles from "./painting.module.css";

/** A place with its paintings as pictures. */
export type Painted = Omit<Place, "paintings"> & { paintings: ReactNode[] };

type Props = {
  place: Painted;
  /** The paintings that are needed by now, 0 to 2. */
  wanted: readonly number[];
  hour: number;
  inside: boolean;
  silent: boolean;
  /** The passage that is being read. */
  open?: number;
  onOpen: (passage?: number) => void;
  /** Its lights leave from here, so the eye follows them to their places. */
  cue: RefObject<HTMLElement | null>;
};

/** Which part of the painting stands in the middle of an upright screen, 0 to 1 from the left. It shows less than half of it. */
const REST = 0.64;
/** A finger that moves this far means the painting, and not a light in it. */
const FAR = 9;

const isUpright = () => matchMedia("(orientation: portrait)").matches;

/**
 * A painted place. One hour turns into the next, small lights rise, and three others can be touched. An upright screen is
 * narrower than the painting: it turns to whatever is being read, and a finger can move it.
 */
export function Painting({ place: { paintings, lamp, figure, passages }, wanted, hour, inside, silent, open, onOpen, cue }: Props) {
  const [ready, setReady] = useState<readonly number[]>([]);
  /** Where a finger or the keyboard has turned it, for as long as the same passage is open. */
  const [turned, setTurned] = useState<{ open?: number; to: number }>();
  const [held, setHeld] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const hand = useRef<{ x: number; from: number; moved: boolean }>(undefined);
  const lights = useMemo(() => floatingLights(48, above(figure)), [figure]);

  const middle = silent ? (figure.x + figure.width * 0.45) / 100 : turned && turned.open === open ? turned.to : open === undefined ? REST : passages[open].x / 100;

  useLayoutEffect(() => {
    if (!inside || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const calm = { duration: 1900, fill: "backwards" as const, easing: "cubic-bezier(0.45, 0.05, 0.2, 1)" };
    const moving: Animation[] = [];
    const marks = [...sheet.current!.querySelectorAll("button")];
    if (isUpright()) {
      // It drifts across once, so every light has been seen.
      const [wide, shown] = [sheet.current!.offsetWidth, sheet.current!.parentElement!.offsetWidth];
      moving.push(sheet.current!.animate([{ translate: `${(shown - wide) * 0.42}px` }, {}], { ...calm, duration: 2600, delay: 200 }));
    }
    const from = cue.current?.firstElementChild?.getBoundingClientRect();
    marks.forEach((mark, at) => {
      const to = mark.getBoundingClientRect();
      const [x, y] = isUpright() || !from ? [0, 0] : [from.left + from.width / 2 - to.left - to.width / 2, from.top + from.height / 2 - to.top - to.height / 2];
      moving.push(mark.animate([{ translate: `${x}px ${y}px`, scale: 0.3, opacity: 0 }, { translate: `${x}px ${y}px`, scale: 0.5, opacity: 1, offset: 0.12 }, { translate: "0 0", scale: 1, opacity: 1 }], { ...calm, delay: 600 + at * 230 }));
    });
    return () => {
      for (const movement of moving) movement.cancel();
    };
  }, [inside, cue]);

  // How much larger it has to be to fill the screen. A stylesheet cannot divide one length by another.
  useLayoutEffect(() => {
    if (!silent) return;
    const fill = () => sheet.current!.style.setProperty("--larger", String(sheet.current!.parentElement!.offsetHeight / sheet.current!.offsetHeight));
    fill();
    addEventListener("resize", fill);
    return () => removeEventListener("resize", fill);
  }, [silent]);

  const takeUp = ({ clientX }: PointerEvent) => {
    if (inside && !silent && isUpright()) hand.current = { x: clientX, from: middle, moved: false };
  };
  const move = ({ clientX, pointerId, currentTarget }: PointerEvent) => {
    if (!hand.current) return;
    const by = clientX - hand.current.x;
    if (!hand.current.moved) {
      if (Math.abs(by) < FAR) return;
      hand.current.moved = true;
      currentTarget.setPointerCapture(pointerId);
      setHeld(true);
    }
    const [wide, shown] = [sheet.current!.offsetWidth, (currentTarget as HTMLElement).offsetWidth];
    const edge = shown / 2 / wide;
    setTurned({ open, to: Math.min(Math.max(hand.current.from - by / wide, edge), 1 - edge) });
  };
  const letGo = () => {
    hand.current = undefined;
    setHeld(false);
  };

  return (
    <div className={styles.scene} data-inside={inside || undefined} data-silent={silent || undefined} data-held={held || undefined} onPointerDown={takeUp} onPointerMove={move} onPointerUp={letGo} onPointerCancel={letGo}>
      <div ref={sheet} className={styles.sheet} style={vars({ "--middle": middle.toFixed(4), "--hour": hour })}>
        {wanted.toSorted().map((at) => (
          <div
            key={at}
            className={styles.time}
            style={vars({ "--shown": ready.includes(at) ? Math.min(Math.max(at ? hour - at + 1 : 1, 0), 1) : 0 })}
            aria-hidden={at !== Math.round(hour)}
            onLoadCapture={() => setReady((before) => (before.includes(at) ? before : [...before, at]))}
          >
            {paintings[at]}
          </div>
        ))}
        <span className={styles.lamp} style={vars({ "--x": lamp.x, "--y": lamp.y })} />
        {inside && <Lights of={lights} />}
        <span className={styles.shade} />
        <div className={styles.marks} inert={!inside || silent}>
          {passages.map(({ x, y, title }, at) => (
            <button
              key={title} type="button" className={clsx("type-action", styles.mark, x > 78 && styles.left, y < 22 && styles.below)} style={vars({ "--x": x, "--y": y })} aria-pressed={at === open}
              onClick={() => onOpen(at === open ? undefined : at)}
              onFocus={({ target }) => { if (target.matches(":focus-visible")) setTurned({ open, to: x / 100 }); }}
            >
              <i /><span>{title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
