"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { vars } from "@/lib/design/vars";
import styles from "./deck.module.css";
import { offsetOf, type DeckState } from "./use-deck";

type Props = {
  deck: DeckState;
  /** What the cards are: "Saints". */
  label: string;
  /**
   * fan      covers held in a hand. The front one opens, the others come forward.
   * turning  the same on a turntable, for the collections on Home. A resting pointer brings a card forward, too.
   * row      posters side by side, straight. Each of them opens at once.
   */
  shape: "fan" | "turning" | "row";
  cards: Array<{ key: string; name: string; card: ReactNode }>;
};

/** How many cards beside the front one can be seen. The others are not there for anybody. */
const REACH = 2;

/** Parts of a card: a finger that moves less than the first only touched it, more than the second turns the deck. */
const TOUCHED = 0.03;
const ENOUGH = 0.16;
/** Seconds a card would keep flying after a throw. */
const THROW = 0.16;

/**
 * Cards of which one lies in front. The deck follows the finger, the arrow keys, a trackpad and its own controls.
 * All of its geometry is in the stylesheet and follows from one number, --at.
 */
export function Deck({ deck, label, shape, cards }: Props) {
  const { at, index, count, turn, turnTo } = deck;
  const stage = useRef<HTMLUListElement>(null);
  const hand = useRef<{ x: number; y: number; card: number; moved: number; speed: number; last: { x: number; time: number }; held: boolean }>(null);
  const pull = useRef<{ by: number; settle?: ReturnType<typeof setTimeout> }>({ by: 0 });
  const focusFollows = useRef(false);
  const turnedFrom = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!focusFollows.current) return;
    focusFollows.current = false;
    stage.current?.querySelector<HTMLElement>('[data-front="true"] :is(a, button)')?.focus({ preventScroll: true });
  }, [index]);

  /** Shows the deck between two cards while a hand holds it. React knows only where it comes to rest. */
  const show = (value: number, held: boolean) => {
    stage.current?.toggleAttribute("data-held", held);
    stage.current?.style.setProperty("--at", String(value));
  };
  const rest = (by: number) => {
    show(at + by, false);
    if (by) turn(by);
  };

  const onPointerDown = ({ isPrimary, button, clientX: x, clientY: y, timeStamp: time, currentTarget }: PointerEvent<HTMLElement>) => {
    if (!isPrimary || button !== 0) return;
    const card = currentTarget.firstElementChild!.clientWidth * (shape === "turning" ? 0.72 : 1);
    hand.current = { x, y, card, moved: 0, speed: 0, last: { x, time }, held: false };
  };
  const onPointerMove = ({ buttons, clientX: x, clientY: y, timeStamp: time, currentTarget, pointerId }: PointerEvent<HTMLElement>) => {
    // Whoever let go outside of the deck, before it moved, does not hold it any more.
    if (!buttons) hand.current = null;
    const now = hand.current;
    if (!now) return;
    now.moved = (now.x - x) / now.card;
    if (!now.held) {
      // Somebody who moves up or down wants to scroll the page.
      if (Math.abs(y - now.y) > Math.abs(x - now.x)) return void (hand.current = null);
      if (Math.abs(now.moved) < TOUCHED) return;
      now.held = true;
      currentTarget.setPointerCapture(pointerId);
    }
    if (time > now.last.time) now.speed = (0.6 * (now.last.x - x) * 1000) / (time - now.last.time) / now.card + 0.4 * now.speed;
    now.last = { x, time };
    show(at + now.moved, true);
  };
  const onPointerUp = ({ type }: PointerEvent<HTMLElement>) => {
    const now = hand.current;
    if (!now?.held) return void (hand.current = null);
    const flown = Math.round(now.moved + now.speed * THROW);
    rest(type === "pointercancel" ? 0 : flown || (Math.abs(now.moved) > ENOUGH ? Math.sign(now.moved) : 0));
    // The click that ends a pull must not open a card.
    setTimeout(() => (hand.current = null));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by = { ArrowRight: 1, ArrowLeft: -1, Home: offsetOf(0, at, count), End: offsetOf(count - 1, at, count) }[event.key];
    if (!by) return;
    event.preventDefault();
    focusFollows.current = true;
    turn(by);
  };

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    // Sideways on a trackpad. React listens passively, but this has to keep the browser from leaving the page.
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = pull.current;
      now.by += event.deltaX / element.firstElementChild!.clientWidth;
      show(at + now.by, true);
      clearTimeout(now.settle);
      now.settle = setTimeout(() => {
        rest(Math.round(now.by) || (Math.abs(now.by) > ENOUGH ? Math.sign(now.by) : 0));
        now.by = 0;
      }, 90);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  });

  /** On a turntable cards also pass under a pointer that rests. Only one that really moves chooses. */
  const onHover = (card: number) => ({ pointerType, clientX: x, clientY: y, buttons }: PointerEvent) => {
    if (shape !== "turning" || pointerType !== "mouse" || buttons || Math.hypot(x - turnedFrom.current.x, y - turnedFrom.current.y) < 28) return;
    turnedFrom.current = { x, y };
    turnTo(card);
  };

  // Hands and keys move the deck as a whole. What can be opened inside it is a link or a button of its own.
  /* oxlint-disable jsx-a11y/no-noninteractive-element-interactions */
  return (
    <section className={styles.deck} aria-label={label} aria-roledescription="carousel" onKeyDown={onKeyDown}>
      <ul
        ref={stage}
        className={`${styles.stage} ${styles[shape]}`}
        style={vars({ "--at": at, "--count": count })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          if (!hand.current?.held) return;
          event.preventDefault();
          event.stopPropagation();
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {cards.map(({ key, name, card }, position) => {
          const offset = Math.abs(offsetOf(position, at, count));
          const front = position === index;
          return (
            <li key={key} className={styles.card} style={vars({ "--i": position })} data-front={front}>
              <div inert={shape === "row" ? offset > REACH : !front}>{card}</div>
              {shape !== "row" && !front && offset <= REACH && (
                <button type="button" className={styles.forward} tabIndex={-1} aria-label={`Bring ${name} forward`} onClick={() => turnTo(position)} onPointerMove={onHover(position)} />
              )}
            </li>
          );
        })}
      </ul>
      <p className="unseen" aria-live="polite">{cards[index]?.name}, {index + 1} of {count}</p>
    </section>
  );
}
