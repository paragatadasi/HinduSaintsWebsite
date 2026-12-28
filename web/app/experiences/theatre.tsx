"use client";

import { useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { depart, printOf } from "@/components/landscape/departure";
import { hasGuest } from "@/lib/design/landscape";
import styles from "./theatre.module.css";

/** Milliseconds until all doors stand (theatre.module.css). */
const RISEN = 1400;

/**
 * The doors of the paper theatre, beside each other. They rise when the page opens, and turn to the mouse. The arrow keys go from
 * one to the next. The page of an experience grows out of its door, so the door says where it stood.
 */
export function Theatre({ children }: { children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const near = useRef<HTMLElement>(null);

  // Pages stay in the document while somebody is elsewhere. Whoever comes back finds the doors standing.
  useLayoutEffect(() => {
    const element = row.current!, since = performance.now();
    return () => {
      if (performance.now() - since > RISEN) element.setAttribute("data-standing", "");
    };
  }, []);

  const lean = (door: HTMLElement | null, aside = 0) => {
    if (door !== near.current) near.current?.style.removeProperty("--aside");
    door?.style.setProperty("--aside", aside.toFixed(3));
    near.current = door;
  };
  const onPointerMove = ({ pointerType, target, clientX }: PointerEvent) => {
    const door = pointerType === "mouse" ? (target as Element).closest("a") : null;
    if (!door) return lean(null);
    const { left, width } = door.getBoundingClientRect();
    lean(door, (clientX - left) / width - 0.5);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const doors = [...event.currentTarget.querySelectorAll("a")], at = doors.findIndex((door) => door === event.target);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: -1 }[event.key];
    if (at < 0 || to === undefined) return;
    event.preventDefault();
    doors.at(to % doors.length)!.focus();
  };

  const onClick = ({ target, button, altKey, ctrlKey, metaKey, shiftKey }: MouseEvent) => {
    const scene = (target as Element).closest("a")?.querySelector<HTMLElement>("[data-doorway]");
    // Any other click opens the page somewhere else.
    if (!scene || button || altKey || ctrlKey || metaKey || shiftKey) return;
    const to = scene.dataset.doorway!;
    depart({ to, from: "arch", box: scene.getBoundingClientRect(), print: hasGuest(to) ? undefined : printOf(scene) });
  };

  // What can be opened is a link of its own. The row only listens to all of them.
  /* oxlint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events */
  return <ul ref={row} className={`page ${styles.doors}`} onPointerMove={onPointerMove} onPointerLeave={() => lean(null)} onKeyDown={onKeyDown} onClickCapture={onClick}>{children}</ul>;
}
