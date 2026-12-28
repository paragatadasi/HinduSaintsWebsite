import { markPage } from "@/lib/design/mark-page";

/**
 * While a hand moves something sideways, the page must neither scroll nor go back to the one before. Safari has to be told so
 * at every move, by a listener it waits for. Every other browser takes it from the style sheet (`touch-action`, and
 * html[data-sideways] in styles/base.css) and scrolls by itself, however much the page has to do at that moment.
 */
export const isAsked = () => "GestureEvent" in window;

/** A push on a trackpad over this element does not take anybody to the page before. */
export function staysHere(element: HTMLElement, signal: AbortSignal) {
  if (isAsked()) return;
  let free: (() => void) | undefined;
  const leave = () => {
    free?.();
    free = undefined;
  };
  element.addEventListener("pointerenter", ({ pointerType }) => {
    if (pointerType !== "touch") free ??= markPage("data-sideways");
  }, { signal });
  element.addEventListener("pointerleave", leave, { signal });
  signal.addEventListener("abort", leave);
}

/** Pixels until it is clear where a hand on a trackpad wants to go. */
const CLEAR = 8;
/** How much further to the side than along the page. */
const ASIDE = 1.25;
/** Milliseconds after which a movement counts half. */
const FADES = 110;

/**
 * Whether two fingers on a trackpad mean to go sideways. A slow hand that only scrolls the page slips to the side again and
 * again, by single pixels. So no movement counts for itself, but all of the last moments together.
 */
export function sideways() {
  let across = 0, along = 0, last = -Infinity;
  return ({ deltaX, deltaY, timeStamp }: Pick<WheelEvent, "deltaX" | "deltaY" | "timeStamp">) => {
    const left = 0.5 ** ((timeStamp - last) / FADES);
    across = across * left + Math.abs(deltaX);
    along = along * left + Math.abs(deltaY);
    last = timeStamp;
    return across >= CLEAR && across > along * ASIDE;
  };
}
