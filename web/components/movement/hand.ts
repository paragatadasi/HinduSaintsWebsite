import { isAsked, sideways, staysHere } from "./sideways";

/**
 * A hand on a window that goes sideways: a finger or a mouse pulls it, two fingers on a trackpad push it. Up and down still
 * scrolls the page. The listeners are the browser's own, because React is told about a finger too late to keep it.
 */
export type Hand = {
  /** The hand has it. From here on the window follows exactly. */
  take: () => void;
  /** So many pixels to the right of where it was taken. */
  pull: (by: number) => void;
  /** Let go there, at this speed in pixels a second. */
  leave: (by: number, speed: number) => void;
  /** One push on a trackpad, on (1) or back (-1). */
  push: (way: 1 | -1) => void;
};

/** Pixels a finger moves before it is clear what it wants: less was only a touch. Safari decides for itself after ten. */
const TOUCHED = 8;
/** A thumb moves in an arc. Only somebody who goes up or down much more than sideways wants to scroll the page. */
const STEEP = 1.3;
/** Milliseconds. Whoever holds still before letting go does not throw. */
const STILL = 80;

export function feel(element: HTMLElement, hand: Hand, signal: AbortSignal) {
  let start: { x: number; y: number } | undefined;
  let last: { from: number; x: number; time: number; speed: number } | undefined;
  /** The last touch was a pull. The click that a browser makes of it must not open what lies below. */
  let pulled = false;
  const on = <Type extends keyof HTMLElementEventMap>(type: Type, react: (event: HTMLElementEventMap[Type]) => void, how?: AddEventListenerOptions) => element.addEventListener(type, react, { signal, ...how });

  const leave = ({ type, clientX: x, timeStamp: time }: PointerEvent) => {
    const now = last;
    start = last = undefined;
    if (!now) return;
    element.removeAttribute("data-held");
    // A call, or a third finger, takes the hand away.
    if (type === "pointercancel") hand.leave(0, 0);
    else hand.leave(x - now.from, time - now.time > STILL ? 0 : now.speed);
  };
  on("pointerdown", ({ isPrimary, button, clientX: x, clientY: y }) => {
    if (!isPrimary || button !== 0) return;
    pulled = false;
    start = { x, y };
  });
  on("pointermove", (event) => {
    const { buttons, clientX: x, clientY: y, timeStamp: time, pointerId } = event;
    // Whoever let go outside of the window does not hold it any more.
    if (!buttons) return leave(event);
    if (last) {
      if (time > last.time) last.speed = (0.6 * (x - last.x) * 1000) / (time - last.time) + 0.4 * last.speed;
      last.x = x;
      last.time = time;
      return hand.pull(x - last.from);
    }
    if (!start) return;
    const across = Math.abs(x - start.x), along = Math.abs(y - start.y);
    if (Math.hypot(across, along) < TOUCHED) return;
    if (along > STEEP * across) return void (start = undefined);
    pulled = true;
    last = { from: x, x, time, speed: 0 };
    element.setPointerCapture(pointerId);
    element.setAttribute("data-held", "");
    hand.take();
  });
  on("pointerup", leave);
  on("pointercancel", leave);
  // Once a finger pulls, it is ours. Otherwise Safari takes it back for scrolling the page at the first slant.
  const asked = isAsked();
  if (asked) on("touchmove", (event) => void (last && event.cancelable && event.preventDefault()), { passive: false });
  on("dragstart", (event) => event.preventDefault());
  on("click", (event) => {
    // A key that opens a link also makes a click, but one without a pointer.
    if (!pulled || !event.detail) return;
    pulled = false;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });

  const pushed = pushes(), aside = sideways();
  on("wheel", (event) => {
    const { ctrlKey, shiftKey, deltaX, deltaY, deltaMode, timeStamp } = event, turned = shiftKey && !deltaX;
    const [across, along] = turned ? [deltaY, 0] : [deltaX, deltaY], line = deltaMode === 1 ? 18 : 1;
    if (ctrlKey) return;
    if (asked && Math.abs(across) > Math.abs(along) * 1.25) event.preventDefault();
    if (!aside({ deltaX: across * line, deltaY: along * line, timeStamp })) return;
    const way = pushed(across * line, timeStamp);
    if (way) hand.push(way);
  }, { passive: !asked });
  staysHere(element, signal);
}

/** Pixels that make a push, and the milliseconds of silence after which the next one begins. */
const PUSH = 38;
const SILENCE = 170;
/** A trackpad rolls on for a second. Within half of it nobody has lifted their fingers and pushed again. */
const AGAIN = 500;

/** One push is one step, however long the trackpad rolls on afterwards. Whoever pushes again meanwhile is felt by the new rise. */
export function pushes() {
  let sum = 0, last = -Infinity, stepped = -Infinity, least = 0, done = false;
  return (by: number, time: number): 1 | -1 | 0 => {
    const size = Math.abs(by);
    if (time - last > SILENCE || (done && time - stepped > AGAIN && size > 12 && size > least * 2.5)) {
      sum = 0;
      done = false;
    }
    last = time;
    least = Math.min(least, size);
    if (done) return 0;
    sum += by;
    if (Math.abs(sum) < PUSH) return 0;
    done = true;
    stepped = time;
    least = size;
    return sum > 0 ? 1 : -1;
  };
}
