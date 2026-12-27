"use client";

import { useLayoutEffect, useRef } from "react";
import styles from "./ripples.module.css";

type Ring = { x: number; y: number; size: number; strength: number; at: number };

/** How long a ring runs, in milliseconds, and how many of them there are at most. */
const RUN = 3200;
const MOST = 24;
/** A hand leaves a ring behind each time it has gone this far. */
const STEP = 58;

/** Somebody else lets a drop fall on this pond: where in it, and how large its rings are (app/experiences/lotus-pond/arrival.ts). */
export const letFall = (pond: Element, drop: Pick<Ring, "x" | "y" | "size">) => pond.dispatchEvent(new CustomEvent("fall", { detail: drop }));

/**
 * Rings on the water, and here and there a glint of the sun. They begin where a hand passes, below a lotus somebody points at,
 * and now and then where a drop falls. It fills the box it stands in, and listens to everything that happens in there. For
 * people who asked for less movement the water is still.
 */
export function Ripples() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const water = canvas.current!;
    const pond = water.parentElement!;
    const context = water.getContext("2d");
    if (!context || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rings: Ring[] = [];
    const light = getComputedStyle(water).color;
    let width = 0, height = 0, scale = 1, frame = 0, seen = false, last: [number, number] | undefined, next = performance.now() + 900;

    const drop = (x: number, y: number, size: number, strength = 0.72) => {
      if (rings.length < MOST) rings.push({ x, y, size, strength, at: performance.now() });
    };
    const draw = (time: number) => {
      frame = seen && !document.hidden ? requestAnimationFrame(draw) : 0;
      if (time > next) {
        next = time + 1500 + Math.random() * 1900;
        drop(width * (0.12 + Math.random() * 0.76), height * (0.1 + Math.random() * 0.8), 0.7 + Math.random() * 0.6);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      context.strokeStyle = light;
      context.lineWidth = 1.25;
      while (rings.length && time - rings[0].at > RUN) rings.shift();
      for (const { x, y, size, strength, at } of rings) for (const late of [0, 0.13, 0.26]) {
        const gone = (time - at) / RUN - late;
        if (gone <= 0) continue;
        // Water nearer to the eye lies lower, so its rings are larger. All of them are seen from the shore.
        const radius = (8 + 92 * (1 - (1 - gone) ** 2)) * size * (0.6 + (0.6 * y) / height);
        context.globalAlpha = Math.max((1 - gone) ** 2 * strength * (1 - late * 1.8), 0);
        context.beginPath();
        context.ellipse(x, y, radius, radius * 0.34, 0, 0, 7);
        context.stroke();
      }
      context.lineWidth = 1.6;
      for (const { x, y, turn, pace } of GLINTS) {
        const [left, top] = [(x + 0.03 * Math.sin(time * 0.00016 * pace + turn)) * width, (y + 0.045 * Math.sin(time * 0.00023 * pace + turn * 2)) * height];
        context.globalAlpha = Math.max(0, Math.sin(time * 0.0009 * pace + turn)) ** 2 * 0.9;
        context.beginPath();
        context.moveTo(left - 7 * pace, top);
        context.lineTo(left + 7 * pace, top);
        context.moveTo(left - 2, top + 4);
        context.lineTo(left + 9 * pace, top + 4);
        context.stroke();
      }
    };
    const wake = () => {
      if (!frame && seen) frame = requestAnimationFrame(draw);
    };

    const size = new ResizeObserver(() => {
      [width, height, scale] = [water.clientWidth, water.clientHeight, Math.min(devicePixelRatio, 2)];
      [water.width, water.height] = [Math.round(width * scale), Math.round(height * scale)];
    });
    const sight = new IntersectionObserver((entries) => {
      seen = entries.at(-1)!.isIntersecting;
      wake();
    });
    const onMove = ({ clientX, clientY }: PointerEvent) => {
      const { left, top } = water.getBoundingClientRect();
      const [x, y] = [clientX - left, clientY - top];
      if (last && Math.hypot(x - last[0], y - last[1]) < STEP) return;
      last = [x, y];
      drop(x, y, 0.42);
    };
    const onOver = ({ target, relatedTarget }: PointerEvent) => {
      const lotus = target instanceof Element ? target.closest("a") : null;
      if (!lotus || lotus.contains(relatedTarget as Node | null)) return;
      const [from, to] = [water.getBoundingClientRect(), lotus.getBoundingClientRect()];
      drop(to.left + to.width / 2 - from.left, to.top + to.height * 0.8 - from.top, 1.25, 0.95);
    };
    const onFall = (event: Event) => {
      const { x, y, size: wide } = (event as CustomEvent<Ring>).detail;
      drop(x, y, wide);
    };
    size.observe(water);
    sight.observe(water);
    document.addEventListener("visibilitychange", wake);
    pond.addEventListener("pointermove", onMove, { passive: true });
    pond.addEventListener("pointerover", onOver, { passive: true });
    pond.addEventListener("fall", onFall);
    return () => {
      size.disconnect();
      sight.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", wake);
      pond.removeEventListener("pointermove", onMove);
      pond.removeEventListener("pointerover", onOver);
      pond.removeEventListener("fall", onFall);
    };
  }, []);

  return <canvas ref={canvas} className={styles.ripples} aria-hidden />;
}

/** Where the sun catches the water. */
const GLINTS = Array.from({ length: 15 }, (_, place) => ({ x: ((place * 37.7 + 9) % 100) / 100, y: ((place * 23.3 + 18) % 86) / 100, turn: place * 1.91, pace: 0.6 + (place % 4) * 0.22 }));
