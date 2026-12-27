"use client";

import clsx from "clsx";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { Icon } from "@/components/icon";
import { depart, printOf } from "@/components/landscape/departure";
import { Ahead } from "@/components/pictures/ahead";
import type { Files } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import { hasGuest } from "@/lib/design/landscape";
import styles from "./panorama.module.css";
import { runDay } from "./run";

/** An experience, and the hour of the day at which somebody passes it. */
export type Stop = {
  slug: string;
  href: string;
  hour: number;
  /** "Dawn", and the short name: "Eight temples". */
  time: string;
  name: string;
  title: string;
  lines: string;
  action: string;
  print: ReactNode;
  /** What its page shows first. It is fetched once somebody has come to that hour. */
  needed: Files[];
};

type Props = {
  stops: Stop[];
  /** The painted day (day.tsx). */
  children: ReactNode;
};

/**
 * One landscape that goes from dawn to night and closes on itself, with an experience at every hour. It follows a finger and
 * a trackpad, the arrow keys, the round prints above it and its own button. The script beside this file moves it.
 */
export function Panorama({ stops, children }: Props) {
  const [chosen, setChosen] = useState(0);
  const day = useRef<ReturnType<typeof runDay>>(null);
  const at = useRef(0);
  const frame = useRef<HTMLDivElement>(null);
  const route = useRef<HTMLUListElement>(null);
  const count = stops.length;
  const focus = (index: number) => route.current?.querySelectorAll("button")[index].focus({ preventScroll: true });

  useLayoutEffect(() => {
    const element = frame.current!;
    const running = runDay(element, {
      stops: stops.map(({ hour }) => hour),
      at: at.current,
      onChoose: (index) => {
        // Whoever was in the words that leave goes on from the way above them.
        if (document.activeElement?.closest("[data-words]") && element.contains(document.activeElement)) focus(index);
        at.current = index;
        setChosen(index);
      }
    });
    day.current = running;
    return running.end;
  }, [stops]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = { ArrowRight: (chosen + 1) % count, ArrowLeft: (chosen - 1 + count) % count, Home: 0, End: count - 1 }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    if (event.key.startsWith("Arrow")) day.current?.turn(event.key === "ArrowRight" ? 1 : -1);
    else day.current?.goTo(index);
    focus(index);
  };

  /** The page of an experience grows out of this window. A pilgrimage paints its first scene itself, and the two others take the picture along. */
  const setOut = (slug: string) => {
    const over = frame.current!.querySelector("h2")!, title = frame.current!.querySelectorAll("h3")[chosen];
    depart({ to: slug, from: "panorama", box: frame.current!.getBoundingClientRect(), words: { over: over.getBoundingClientRect(), title: title.getBoundingClientRect(), size: Number.parseFloat(getComputedStyle(title).fontSize) }, print: hasGuest(slug) ? undefined : printOf(frame.current!) });
  };

  const next = stops[(chosen + 1) % count];
  // The keys belong to everything in here, and each thing in here can be used without them.
  /* oxlint-disable jsx-a11y/no-static-element-interactions */
  return (
    <div className={styles.panorama} onKeyDown={onKeyDown}>
      <ul ref={route} className={styles.route} aria-label="Choose an experience">
        {stops.map(({ slug, time, name, print }, index) => (
          <li key={slug}>
            <button type="button" className={styles.stop} aria-label={`${time}, ${name}`} aria-pressed={index === chosen} onClick={() => day.current?.goTo(index)}>
              <span className={styles.print}>{print}</span>
              <span><em>{time}</em>{name}</span>
            </button>
          </li>
        ))}
      </ul>

      <div ref={frame} className={styles.window} data-ground="marigold">
        {children}
        <div className={styles.copy}>
          <h2 className={`type-lead ${styles.over}`}><em>Experiences</em> <span className="accent">{two(chosen + 1)} / {two(count)}</span></h2>
          <div className={styles.pages} aria-live="polite" aria-atomic="true">
            {stops.map(({ slug, href, hour, title, lines, action, name }, index) => (
              <div key={slug} className={clsx(styles.words, WIDTHS[hour])} data-words inert={index !== chosen} aria-hidden={index !== chosen}>
                <h3 className={`type-hero ${styles.title}`}><Lean>{title}</Lean></h3>
                <p className={styles.lines}>{lines}</p>
                <Action href={href} line onNavigate={() => setOut(slug)}>{action}<span className="unseen"> · {name}</span></Action>
              </div>
            ))}
          </div>
        </div>
        <button type="button" className={`type-action ${styles.next}`} data-ground="paper" aria-label={`Next: ${next.name}`} onClick={() => day.current?.turn(1)}>
          <span>Next<span className={styles.name}> · {next.name}</span></span>
          <Icon name="arrow-right" />
        </button>
      </div>
      <Ahead files={stops[chosen].needed} />
    </div>
  );
}

const two = (value: number) => String(value).padStart(2, "0");

/** What comes down on the right side of an hour, and how much room it leaves for the words. */
const WIDTHS = [styles.besideTree, undefined, styles.besidePeacock, styles.besideLeaves];
