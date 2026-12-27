"use client";

import { useEffect } from "react";
import { whenStill } from "@/components/movement/still";

const THING = "a, button";
/** Milliseconds a thing stays pressed after a finger has chosen it. A mouse holds it down for as long as it wants. */
const CHOSEN = 280;
/** Milliseconds after a step of the scroll in which a hand on a mouse only trembles. */
const SCROLLS = 140;

/**
 * Says what a hand means: data-pointed on what a mouse has gone to, and data-pressed on what somebody chooses. The browser's
 * own :hover and :active say more than that. They are also there when the page slides below a mouse that lies still, and when a
 * finger rests for a moment before it scrolls. Then poster after poster would come forward, just when a phone or a laptop needs
 * all it has for the scroll. Whatever moves asks for these two, mostly through --up and --press (styles/base.css).
 */
export function AnswersHand() {
  useEffect(() => {
    const off = new AbortController(), { signal } = off, listens = { capture: true, passive: true, signal };
    let pointed: Element | undefined, pressed: Element | undefined;
    /** What a finger lies on. Whether it chooses that, or scrolls, is known when it has gone. */
    let touched: Element | undefined;
    let x = NaN, y = NaN, scrolled = -Infinity, timer = 0, waits = false;

    const thingAt = (target: EventTarget | null) => (target instanceof Element && target.closest(THING)) || undefined;
    const point = (thing?: Element) => {
      if (thing === pointed) return;
      pointed?.removeAttribute("data-pointed");
      thing?.setAttribute("data-pointed", "");
      pointed = thing;
    };
    const letGo = () => {
      clearTimeout(timer);
      pressed?.removeAttribute("data-pressed");
      pressed = undefined;
    };
    const press = (thing: Element, { clientX, clientY }: PointerEvent) => {
      letGo();
      // The light on a printed sheet stands where it is touched (components/pictures/answer.tsx).
      const light = thing.querySelector<HTMLElement>("[data-light]");
      if (light) {
        const { left, top } = light.getBoundingClientRect();
        light.style.setProperty("--x", `${clientX - left}px`);
        light.style.setProperty("--y", `${clientY - top}px`);
      }
      thing.setAttribute("data-pressed", "");
      pressed = thing;
    };

    addEventListener("scroll", ({ timeStamp }) => { scrolled = timeStamp; }, { passive: true, signal });
    addEventListener("pointermove", ({ pointerType, clientX, clientY, target, timeStamp }) => {
      if (pointerType === "touch" || (clientX === x && clientY === y) || timeStamp - scrolled < SCROLLS) return;
      [x, y] = [clientX, clientY];
      point(thingAt(target));
    }, listens);
    // It slid away from below the mouse. It goes back once the page rests.
    addEventListener("pointerout", async ({ pointerType, relatedTarget }) => {
      if (waits || !pointed || pointerType === "touch" || (relatedTarget instanceof Node && pointed.contains(relatedTarget))) return;
      waits = true;
      await whenStill(signal);
      waits = false;
      if (!pointed?.matches(":hover")) point();
    }, listens);

    addEventListener("pointerdown", (event) => {
      const { pointerType, isPrimary, button, target } = event, thing = isPrimary && button === 0 ? thingAt(target) : undefined;
      if (pointerType === "touch") touched = thing;
      else if (thing) press(thing, event);
    }, listens);
    addEventListener("pointerup", (event) => {
      if (event.pointerType !== "touch") return letGo();
      // Whoever pulled a row of cards has let go of the row and not of a card.
      if (touched && thingAt(event.target) === touched) {
        press(touched, event);
        timer = window.setTimeout(letGo, CHOSEN);
      }
      touched = undefined;
    }, listens);
    addEventListener("pointercancel", () => {
      touched = undefined;
      letGo();
    }, listens);

    return () => {
      off.abort();
      letGo();
      point();
    };
  }, []);
  return null;
}
