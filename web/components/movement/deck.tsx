"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { PageLink } from "@/components/actions/page-link";
import { vars } from "@/lib/design/vars";
import styles from "./deck.module.css";
import { landing } from "./landing";
import { isAsked, sideways, staysHere } from "./sideways";
import { around, offsetOf, type DeckState } from "./use-deck";

type Props = {
  deck: DeckState;
  /** What the cards are: "Saints". */
  label: string;
  /**
   * fan      covers held in a hand. Each of them opens. The others come forward when a mouse rests on them.
   * turning  the same on a turntable, for the collections on Home. Only the front one opens, and a touch brings the others there.
   * row      posters side by side, straight. Each of them opens at once.
   */
  shape: "fan" | "turning" | "row";
  cards: Array<{ key: string; name: string; href?: string; card: ReactNode }>;
  /** Somebody chose a card of a fan that does not lie in front. */
  onOpen?: (index: number) => void;
  /** That card. It rises over the others before its page opens. */
  opening?: number;
  /** How many cards the deck leafs through on its way to the one in front. It takes its time, and a touch ends it. */
  leafing?: number;
};

/** How many cards beside the front one can be seen. The others are not there for anybody. */
const REACH = 2;
/** With more cards than this, only those near the front are on the page, and on each side one more than can be seen. */
const MANY = 40;
const AHEAD = REACH + 1;
/** Further than anybody wants to watch: a deck of many is there at once. */
const FAR = 14;

/** Pixels a finger moves before it is clear what it wants: less was only a touch. Safari decides for itself after ten. */
const TOUCHED = 8;
/** A thumb moves in an arc. Only somebody who goes up or down much more than sideways wants to scroll the page. */
const STEEP = 1.3;
/** Seconds a card keeps flying after a throw. A row of many posters is made for going through quickly. */
const THROW = { fan: 0.16, turning: 0.16, row: 0.28 };
/** Milliseconds. Whoever holds a card still before letting go does not throw it. */
const STILL = 80;

/** Milliseconds a mouse rests on a card until it means it. */
const MEANT = 140;
/** Pixels. A hand that rests still trembles a little. */
const TREMBLE = 4;
/** Pixels a mouse goes on after a turn, before it can mean the card that lies below it now. */
const ONWARD = 28;

/**
 * Cards of which one lies in front. The deck follows the finger, the arrow keys, a trackpad and its own controls.
 * All of its geometry is in the stylesheet and follows from one number, --at.
 */
export function Deck({ deck, label, shape, cards, onOpen, opening, leafing }: Props) {
  const { at, index, count, turn, turnTo } = deck;
  const stage = useRef<HTMLUListElement>(null);
  const hand = useRef<{ x: number; y: number; card: number; moved: number; speed: number; last: { x: number; time: number }; held: boolean }>(null);
  const pull = useRef<{ by: number; settle?: ReturnType<typeof setTimeout>; aside?: ReturnType<typeof sideways> }>({ by: 0 });
  /** The last touch was a pull. The click that Safari makes of it, some time later, must not open a card. */
  const pulled = useRef(false);
  const focusFollows = useRef(false);
  /** Where the mouse is, the card it is about to ask for, and where it was when the deck last turned. */
  const mouse = useRef<{ x: number; y: number; asks?: ReturnType<typeof setTimeout>; turned: { x: number; y: number }; clicked?: { x: number; y: number } }>({ x: 0, y: 0, turned: { x: 0, y: 0 } });

  const many = count > MANY;
  /** The first and the last place of a deck of many that was in front since it last lay still. The cards between them are all on the page. */
  const [passed, setPassed] = useState([at, at]);
  const far = many && Math.max(passed[0] - at, at - passed[1]) > FAR;
  const [low, high] = far ? [at, at] : [Math.min(passed[0], at), Math.max(passed[1], at)];
  const there = cards.flatMap((_, position) => (!many || around(position - low + AHEAD, count) <= high - low + 2 * AHEAD ? [position] : []));

  useEffect(() => {
    if (!focusFollows.current) return;
    focusFollows.current = false;
    stage.current?.querySelector<HTMLElement>('[data-front="true"] :is(a, button)')?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    const { current: now } = mouse;
    return () => clearTimeout(now.asks);
  }, []);

  /** Where the deck is at this moment, also on its way. */
  const shown = () => Number(getComputedStyle(stage.current!).getPropertyValue("--at"));
  /** Pixels a hand moves for one turn. */
  const wayOf = (element: Element) => element.firstElementChild!.clientWidth;

  /** Shows the deck between two cards while a hand holds it. React knows only where it comes to rest. */
  const show = (value: number, held: boolean) => {
    stage.current?.toggleAttribute("data-held", held);
    stage.current?.style.setProperty("--at", String(value));
    if (many && (Math.floor(value) < low || Math.ceil(value) > high)) setPassed([Math.min(low, Math.floor(value)), Math.max(high, Math.ceil(value))]);
  };
  const rest = (by: number) => {
    // It goes on from the speed of the hand, while a turn by a button begins and ends slowly.
    stage.current?.toggleAttribute("data-let-go", true);
    show(at + by, false);
    if (by) turn(by);
  };

  /** Whatever turned the deck has brought another card under the mouse, which did not ask for that one. */
  const turned = (x: number, y: number) => {
    clearTimeout(mouse.current.asks);
    mouse.current.turned = { x, y };
  };
  /**
   * The deck turns to the card a mouse rests on, so whoever looks around finds more and more of them. A finger cannot point,
   * and neither does a mouse that lies still while the page scrolls below it.
   */
  const pointAt = ({ pointerType, buttons, movementX, movementY, clientX: x, clientY: y, target, currentTarget }: PointerEvent<HTMLElement>) => {
    const now = mouse.current;
    if ((shape !== "fan" && shape !== "turning") || leafing || opening !== undefined || pointerType === "touch" || buttons || !(movementX || movementY)) return;
    if (Math.hypot(x - now.x, y - now.y) < TREMBLE) return;
    clearTimeout(now.asks);
    [now.x, now.y] = [x, y];
    const card = there[[...currentTarget.children].findIndex((one) => one.contains(target as Node) && getComputedStyle(one).opacity !== "0")];
    if (card === undefined || card === index || Math.hypot(x - now.turned.x, y - now.turned.y) < ONWARD) return;
    now.asks = setTimeout(() => {
      turned(x, y);
      turnTo(card);
    }, MEANT);
  };

  /** Whoever clicks while the deck still turns to the card they pointed at means that one, and not the one that passes below the mouse. */
  const meantAt = (position: number, x: number, y: number) => {
    const { turned: last } = mouse.current, turns = Math.abs(shown() - at) > 0.1;
    return turns && Math.hypot(x - last.x, y - last.y) < ONWARD ? index : position;
  };

  const onPointerLeave = ({ clientX: x, clientY: y }: PointerEvent<HTMLElement>) => {
    const { x: lastX, y: lastY, asks } = mouse.current;
    // A card that turned away from below a resting mouse has not made it leave. Whoever does, and comes back, is heard again.
    if (Math.hypot(x - lastX, y - lastY) < TREMBLE) clearTimeout(asks);
    else turned(0, 0);
  };

  const onPointerDown = ({ isPrimary, button, clientX: x, clientY: y, timeStamp: time, currentTarget }: PointerEvent<HTMLElement>) => {
    clearTimeout(mouse.current.asks);
    if (!isPrimary || button !== 0) return;
    pulled.current = Boolean(leafing);
    // Whoever takes hold of the cards while they fly past keeps the one they see.
    if (leafing) rest(Math.round(shown()) - at);
    const card = wayOf(currentTarget) * (shape === "turning" ? 0.72 : 1);
    hand.current = { x, y, card, moved: 0, speed: 0, last: { x, time }, held: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const { buttons, clientX: x, clientY: y, timeStamp: time, currentTarget, pointerId } = event;
    // Whoever let go outside of the deck, before it moved, does not hold it any more.
    if (!buttons) hand.current = null;
    const now = hand.current;
    if (!now) return pointAt(event);
    now.moved = (now.x - x) / now.card;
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
  const onPointerUp = ({ type, clientX: x, clientY: y, timeStamp: time }: PointerEvent<HTMLElement>) => {
    const now = hand.current;
    hand.current = null;
    if (!now?.held) return;
    turned(x, y);
    if (type === "pointercancel") return rest(0);
    rest(landing((now.x - x) / now.card, time - now.last.time > STILL ? 0 : now.speed, THROW[shape]));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by = { ArrowRight: 1, ArrowLeft: -1, Home: offsetOf(0, at, count), End: offsetOf(count - 1, at, count) }[event.key];
    if (!by) return;
    event.preventDefault();
    focusFollows.current = true;
    turned(mouse.current.x, mouse.current.y);
    turn(by);
  };

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const asked = isAsked();
    // Sideways on a trackpad. Whoever scrolls the page past the cards does not turn them.
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      if (asked && Math.abs(event.deltaX) > Math.abs(event.deltaY)) event.preventDefault();
      const now = pull.current;
      now.aside ??= sideways();
      if (!now.aside(event) || leafing) return;
      turned(event.clientX, event.clientY);
      now.by += event.deltaX / wayOf(element);
      show(at + now.by, true);
      clearTimeout(now.settle);
      now.settle = setTimeout(() => {
        rest(landing(now.by));
        now.by = 0;
      }, 90);
    };
    element.addEventListener("wheel", onWheel, { passive: !asked });
    return () => element.removeEventListener("wheel", onWheel);
  });

  useEffect(() => {
    const element = stage.current!, off = new AbortController();
    staysHere(element, off.signal);
    // Once a finger pulls the deck, it is ours. Otherwise Safari takes it back for scrolling the page at the first slant.
    const onTouchMove = (event: TouchEvent) => hand.current?.held && event.cancelable && event.preventDefault();
    if (isAsked()) element.addEventListener("touchmove", onTouchMove, { passive: false, signal: off.signal });
    return () => off.abort();
  }, []);

  // Hands and keys move the deck as a whole. What can be opened inside it is a link or a button of its own.
  /* oxlint-disable jsx-a11y/no-noninteractive-element-interactions */
  return (
    <section aria-label={label} aria-roledescription="carousel" onKeyDown={onKeyDown}>
      <ul
        ref={stage}
        className={`${styles.stage} ${styles[shape]}`}
        data-leafing={leafing && true}
        data-at-once={far || undefined}
        style={vars({ "--at": at, "--count": count, "--way": leafing })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onTransitionEnd={({ propertyName, currentTarget }) => {
          if (propertyName !== "--at") return;
          currentTarget.toggleAttribute("data-let-go", false);
          if (many) setPassed([at, at]);
        }}
        onClickCapture={(event) => {
          // A key that opens a card also makes a click, but one without a pointer.
          if (!pulled.current || !event.detail) return;
          pulled.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {there.map((position) => {
          const { key, name, href, card } = cards[position];
          const offset = Math.abs(offsetOf(position, at, count));
          const front = position === index;
          const beside = !front && offset <= REACH;
          return (
            <li key={key} className={styles.card} style={vars({ "--i": position })} data-front={front} data-opening={position === opening || undefined}>
              {/* In a row of four, the one on the far side is on its way from one end to the other. */}
              <div inert={shape === "row" ? offset > REACH || 2 * offset >= count : !front}>{card}</div>
              {shape === "fan" && beside && href && (
                <PageLink
                  href={href}
                  className={styles.forward}
                  tabIndex={-1}
                  aria-label={name}
                  onClick={({ clientX: x, clientY: y }) => { mouse.current.clicked = { x, y }; }}
                  onNavigate={(event) => {
                    event.preventDefault();
                    const { x, y } = mouse.current.clicked!;
                    onOpen?.(meantAt(position, x, y));
                  }}
                />
              )}
              {shape === "turning" && beside && (
                <button
                  type="button"
                  className={styles.forward}
                  tabIndex={-1}
                  aria-label={`Bring ${name} forward`}
                  onClick={({ clientX, clientY }) => {
                    turned(clientX, clientY);
                    turnTo(position);
                  }}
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
