"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { spare } from "@/lib/design/saves-data";
import { BEAT, clothOf, flutter } from "./flutter";

/** Milliseconds. Nobody waits longer for the last piece of a scene. */
const PATIENCE = 1500;

/**
 * The air in a painted scene that nobody walks through, such as the one in an arch. Its pictures are fetched when it is less
 * than a screen away. The scene says data-here once all of them can be shown, and data-live while somebody can see it: then
 * its flag flies and everything in it moves by itself.
 */
export function Breeze(props: ComponentProps<"span">) {
  const scene = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = scene.current!, canvas = element.querySelector("canvas"), calm = matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0, beat = 0, last = 0, late = 0, gone = false, cloth: ImageBitmap | undefined;
    const show = () => {
      if (gone) return;
      if (canvas) flutter(canvas, cloth, last);
      element.setAttribute("data-here", "");
    };
    const near = new IntersectionObserver((entries) => {
      if (!entries.at(-1)!.isIntersecting) return;
      near.disconnect();
      // A drawing for windows of another shape is not on the screen, and nobody needs it.
      const pictures = [...element.querySelectorAll("img")].filter((picture) => picture.getClientRects().length);
      for (const picture of pictures) {
        spare(picture, picture.clientWidth);
        picture.loading = "eager";
      }
      const ready: Array<Promise<unknown>> = pictures.map((picture) => picture.decode().catch(() => undefined));
      if (canvas) {
        canvas.width = Math.min(840, Math.round(canvas.clientWidth * Math.max(2, devicePixelRatio)));
        canvas.height = canvas.width / 2;
        ready.push(clothOf(canvas.dataset.cloth!).then((one) => cloth = one, () => undefined));
      }
      late = window.setTimeout(show, PATIENCE);
      void Promise.all(ready).then(show);
    }, { rootMargin: "100% 0px" });
    near.observe(element);

    const wave = (now: number) => {
      flutter(canvas!, cloth, last = now);
      beat = window.setTimeout(() => (request = requestAnimationFrame(wave)), BEAT);
    };
    const rest = () => {
      clearTimeout(beat);
      cancelAnimationFrame(request);
    };
    const sight = new IntersectionObserver((entries) => {
      const seen = entries.at(-1)!.isIntersecting;
      element.toggleAttribute("data-live", seen);
      rest();
      if (seen && canvas && !calm.matches) request = requestAnimationFrame(wave);
    });
    sight.observe(element);
    return () => {
      gone = true;
      clearTimeout(late);
      near.disconnect();
      sight.disconnect();
      rest();
      element.removeAttribute("data-live");
    };
  }, []);

  return <span ref={scene} aria-hidden {...props} />;
}
