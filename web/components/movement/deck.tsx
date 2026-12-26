"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { vars } from "@/lib/design/vars";
import styles from "./deck.module.css";
import { landing } from "./landing";
import { offsetOf, type DeckState } from "./use-deck";

type Props = {
  deck: DeckState;
  /** What the cards are: "Saints". */
  label: string;
  /**
   * fan      covers held in a hand. The front one opens, the others come forward. The one a mouse points at comes out of the
   *          hand where it is, and opens, too.
   * turning  the same on a turntable, for the collections on Home. A resting pointer brings a card forward, too.
   * row      posters side by side, straight. Each of them opens at once.
   * dissolve photographs above each other, as large as the place they are given. One sinks into the ground while the next
   *          comes out of it.
   */
  shape: "fan" | "turning" | "row" | "dissolve";
  cards: Array<{ key: string; name: string; card: ReactNode }>;
};

/** How many cards beside the front one can be seen. The others are not there for anybody. */
const REACH = 2;

/** Pixels a finger moves before it is clear what it wants: less was only a touch. */
const TOUCHED = 6;
/** A thumb moves in an arc. Only somebody who goes up or down much more than sideways wants to scroll the page. */
const STEEP = 1.3;
/** Seconds a card keeps flying after a throw. A row of many posters is made for going through quickly. */
const THROW = { fan: 0.16, turning: 0.16, row: 0.28, dissolve: 0.16 };
/** Milliseconds. Whoever holds a card still before letting go does not throw it. */
const STILL = 80;

/**
 * Cards of which one lies in front. The deck follows the finger, the arrow keys, a trackpad and its own controls.
 * All of its geometry is in the stylesheet and follows from one number, --at.
 */
export function Deck({ deck, label, shape, cards }: Props) {
  const { at, index, count, turn, turnTo } = deck;
  const stage = useRef<HTMLUListElement>(null);
  const hand = useRef<{ x: number; y: number; card: number; moved: number; speed: number; last: { x: number; time: number }; held: boolean }>(null);
  const pull = useRef<{ by: number; settle?: ReturnType<typeof setTimeout> }>({ by: 0 });
  /** The last touch was a pull. The click that Safari makes of it, some time later, must not open a card. */
  const pulled = useRef(false);
  const focusFollows = useRef(false);
  const turnedFrom = useRef({ x: 0, y: 0 });
  /** The card of a fan that a mouse points at. */
  const [risen, setRisen] = useState<number>();

  useEffect(() => {
    if (!focusFollows.current) return;
    focusFollows.current = false;
    stage.current?.querySelector<HTMLElement>('[data-front="true"] :is(a, button)')?.focus({ preventScroll: true });
  }, [index]);

  // Whoever comes back to this page points at something else by then.
  useEffect(() => () => setRisen(undefined), []);

  /** Pixels a hand moves for one turn. Photographs above each other need no way as long as they are wide. */
  const wayOf = (element: Element) => element.firstElementChild!.clientWidth * (shape === "dissolve" ? 0.5 : 1);
  /** Nobody leafs through photographs that dissolve: one pull brings the next one and never a third. */
  const within = (by: number) => (shape === "dissolve" ? Math.min(1, Math.max(-1, by)) : by);

  /** Shows the deck between two cards while a hand holds it. React knows only where it comes to rest. */
  const show = (value: number, held: boolean) => {
    if (held) setRisen(undefined);
    stage.current?.toggleAttribute("data-held", held);
    stage.current?.style.setProperty("--at", String(value));
  };
  const rest = (by: number) => {
    // It goes on from the speed of the hand, while a turn by a button begins and ends slowly.
    stage.current?.toggleAttribute("data-let-go", true);
    show(at + by, false);
    if (by) turn(by);
  };

  const onPointerDown = ({ isPrimary, button, clientX: x, clientY: y, timeStamp: time, currentTarget }: PointerEvent<HTMLElement>) => {
    if (!isPrimary || button !== 0) return;
    pulled.current = false;
    const card = wayOf(currentTarget) * (shape === "turning" ? 0.72 : 1);
    hand.current = { x, y, card, moved: 0, speed: 0, last: { x, time }, held: false };
  };
  /**
   * A mouse over a fan. A finger cannot point, so it brings a card to the front first. While the fan turns, cards pass
   * under a pointer that is not looking for them, and at both ends lie some that nobody sees.
   */
  const pointAt = ({ pointerType, target, currentTarget }: PointerEvent<HTMLElement>) => {
    if (shape !== "fan" || pointerType === "touch" || currentTarget.getAnimations().length) return;
    const card = [...currentTarget.children].findIndex((one) => one.contains(target as Node) && getComputedStyle(one).opacity !== "0");
    setRisen(card < 0 ? undefined : card);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const { buttons, clientX: x, clientY: y, timeStamp: time, currentTarget, pointerId } = event;
    // Whoever let go outside of the deck, before it moved, does not hold it any more.
    if (!buttons) hand.current = null;
    const now = hand.current;
    if (!now) return pointAt(event);
    now.moved = within((now.x - x) / now.card);
    if (!now.held) {
      const across = Math.abs(x - now.x);
      const along = Math.abs(y - now.y);
      if (Math.hypot(across, along) < TOUCHED) return;
      if (along > STEEP * across) return void (hand.current = null);
      now.held = pulled.current = true;
      currentTarget.setPointerCapture(pointerId);
    }
    if (time > now.last.time) now.speed = (0.6 * (now.last.x - x) * 1000) / (time - now.last.time) / now.card + 0.4 * now.speed;
    now.last = { x, time };
    show(at + now.moved, true);
  };
  const onPointerUp = ({ type, clientX: x, timeStamp: time }: PointerEvent<HTMLElement>) => {
    const now = hand.current;
    hand.current = null;
    if (!now?.held) return;
    if (type === "pointercancel") return rest(0);
    rest(within(landing((now.x - x) / now.card, time - now.last.time > STILL ? 0 : now.speed, THROW[shape])));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by = { ArrowRight: 1, ArrowLeft: -1, Home: offsetOf(0, at, count), End: offsetOf(count - 1, at, count) }[event.key];
    if (!by) return;
    event.preventDefault();
    focusFollows.current = true;
    setRisen(undefined);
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
      now.by = within(now.by + event.deltaX / wayOf(element));
      show(at + now.by, true);
      clearTimeout(now.settle);
      now.settle = setTimeout(() => {
        rest(landing(now.by));
        now.by = 0;
      }, 90);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  });

  // Once a finger pulls the deck, it is ours. Otherwise Safari takes it back for scrolling the page at the first slant.
  useEffect(() => {
    const element = stage.current;
    const onTouchMove = (event: TouchEvent) => hand.current?.held && event.cancelable && event.preventDefault();
    element?.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => element?.removeEventListener("touchmove", onTouchMove);
  }, []);

  /** On a turntable cards also pass under a pointer that rests. Only one that really moves chooses. */
  const onHover = (card: number) => ({ pointerType, clientX: x, clientY: y, buttons }: PointerEvent) => {
    if (shape !== "turning" || pointerType !== "mouse" || buttons || Math.hypot(x - turnedFrom.current.x, y - turnedFrom.current.y) < 28) return;
    turnedFrom.current = { x, y };
    turnTo(card);
  };

  // Hands and keys move the deck as a whole. What can be opened inside it is a link or a button of its own.
  /* oxlint-disable jsx-a11y/no-noninteractive-element-interactions */
  return (
    <section className={shape === "dissolve" ? styles.whole : undefined} aria-label={label} aria-roledescription="carousel" onKeyDown={onKeyDown}>
      <ul
        ref={stage}
        className={`${styles.stage} ${styles[shape]}`}
        style={vars({ "--at": at, "--count": count })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setRisen(undefined)}
        onTransitionEnd={({ propertyName, currentTarget }) => propertyName === "--at" && currentTarget.toggleAttribute("data-let-go", false)}
        onClickCapture={(event) => {
          // A key that opens a card also makes a click, but one without a pointer.
          if (!pulled.current || !event.detail) return;
          pulled.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {cards.map(({ key, name, card }, position) => {
          const offset = offsetOf(position, at, count);
          const reached = Math.abs(offset) <= REACH;
          const front = position === index;
          const up = position === risen;
          return (
            <li
              key={key}
              className={styles.card}
              // The others make room for the one that has risen: −1 to the left, 1 to the right.
              style={vars({ "--i": position, "--room": risen === undefined ? 0 : Math.sign(offset - offsetOf(risen, at, count)) })}
              data-front={front}
              data-risen={risen === undefined ? undefined : up}
            >
              <div inert={shape === "row" ? !reached : !front && !up}>{card}</div>
              {(shape === "fan" || shape === "turning") && !front && reached && (
                <button
                  type="button"
                  className={styles.forward}
                  tabIndex={-1}
                  aria-label={`Bring ${name} forward`}
                  // A risen card leaves a little of its place free. Who presses there means the card.
                  onClick={({ currentTarget }) => (up ? currentTarget.parentElement?.querySelector("a")?.click() : turnTo(position))}
                  onPointerMove={onHover(position)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <p className="unseen" aria-live="polite">{cards[index]?.name}, {index + 1} of {count}</p>
    </section>
  );
}
