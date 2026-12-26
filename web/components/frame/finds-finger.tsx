"use client";

import { useEffect } from "react";

/** The light on a printed sheet stands where somebody touches it (components/pictures/answer.tsx). */
export function FindsFinger() {
  useEffect(() => {
    const onDown = ({ target, clientX, clientY }: PointerEvent) => {
      const light = target instanceof Element ? target.closest("a, button")?.querySelector<HTMLElement>("[data-light]") : null;
      if (!light) return;
      const { left, top } = light.getBoundingClientRect();
      light.style.setProperty("--x", `${clientX - left}px`);
      light.style.setProperty("--y", `${clientY - top}px`);
    };
    addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      removeEventListener("pointerdown", onDown);
    };
  }, []);
  return null;
}
