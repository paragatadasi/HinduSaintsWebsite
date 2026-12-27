"use client";

import type { Route } from "next";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { Icon, type IconName } from "@/components/icon";
import { Lean } from "@/components/type/lean";
import { markedPage, markPage } from "@/lib/design/mark-page";
import { savesData } from "@/lib/design/saves-data";
import { plain, wholeLine, widestWord } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import styles from "./ribbon.module.css";

export type RibbonPart = {
  /** The last part of its address, or null for the page itself. */
  segment: string | null;
  label: string;
  icon: IconName;
};

type Props = {
  base: string;
  /** Whose parts these are. The ribbon says it as soon as the opening is out of sight. */
  name: string;
  parts: RibbonPart[];
  /** Words for the way back to the first part, at the end of every other one: "Back to his life". */
  back?: string;
  /** The part that is open. */
  children: ReactNode;
};

/**
 * The parts of a saint, a place or a tradition, each at an address of its own. The ribbon stays below the header while
 * people read, and then also says what they are reading about. Only parts that have something in them are offered, and with a
 * single one there is no ribbon.
 */
export function Ribbon({ base, name, parts, back, children }: Props) {
  const here = useSelectedLayoutSegment();
  const start = useRef<HTMLDivElement>(null);
  const chosen = useRef(false);
  /** How far somebody had read in a part when they chose another. */
  const read = useRef(new Map<string | null, number>());

  /** How far it is until the ribbon stands below the header. Less than nothing for whoever is further down already. */
  const toStart = () => start.current!.getBoundingClientRect().top;

  // Headings stay clear of it (styles/base.css), until somebody leaves this page.
  const alone = parts.length < 2;
  useLayoutEffect(() => {
    if (alone) return;
    return markPage("data-ribbon");
  }, [alone]);

  // Below the window counts as in sight. Otherwise nobody would hear of somebody who jumps from above it to the end of the page.
  useLayoutEffect(() => {
    if (alone) return;
    const ribbon = start.current!.nextElementSibling!;
    const watch = new IntersectionObserver((seen) => ribbon.toggleAttribute("data-pinned", !seen.at(-1)!.isIntersecting), { rootMargin: "-1px 0px 99999px" });
    watch.observe(start.current!);
    return () => watch.disconnect();
  }, [alone]);

  // A part that was chosen begins right below the ribbon. Whoever comes back to one finds the line they left it at.
  useLayoutEffect(() => {
    if (!chosen.current) return;
    chosen.current = false;
    scrollBy({ top: toStart() + (read.current.get(here) ?? 0), behavior: "instant" });
  }, [here]);

  const choose = (segment: string | null) => {
    if (segment === here) {
      scrollBy({ top: toStart() });
      return;
    }
    read.current.set(here, Math.max(0, -toStart()));
    chosen.current = true;
  };

  /** With the keyboard, the arrows open one part after the other, and Home and End the first and the last. */
  const onKeyDown = (event: KeyboardEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const links = [...event.currentTarget.closest("ul")!.querySelectorAll("a")];
    const at = links.indexOf(event.currentTarget);
    const next = { ArrowLeft: at - 1, ArrowRight: (at + 1) % links.length, Home: 0, End: -1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    links.at(next)!.focus({ preventScroll: true });
    links.at(next)!.click();
  };

  if (alone) return children;
  return (
    <>
      <div ref={start} className={styles.start} dangerouslySetInnerHTML={markedPage("data-ribbon")} />
      <nav aria-label={`About ${plain(name)}`} className={styles.ribbon}>
        <p className={`type-name ${styles.name}`} aria-hidden="true"><span style={vars({ "--whole": wholeLine(name), "--widest": widestWord(name) })}><Lean>{name}</Lean></span></p>
        <ul className={`type-action ${styles.parts}`} style={vars({ "--parts": parts.length })}>
          {parts.map(({ segment, label: part, icon }) => (
            <li key={part}>
              <Link href={(segment ? `${base}/${segment}` : base) as Route} prefetch={savesData() ? false : "auto"} scroll={false} className={styles.part} aria-current={segment === here ? "page" : undefined} onNavigate={() => choose(segment)} onKeyDown={onKeyDown}>
                <Icon name={icon} />{part}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
      {here && back && <p className={styles.back}><Action href={base} scroll={false} onNavigate={() => choose(null)} arrow="left" tone="accent">{back}</Action></p>}
    </>
  );
}
