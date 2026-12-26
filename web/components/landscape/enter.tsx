"use client";

import { useRef, type ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { depart } from "./departure";
import styles from "./entrance.module.css";

type Props = {
  href: string;
  /** The slug of a pilgrimage: its page grows out of the land around this link and takes the words along, as it does on Home. */
  grows?: string;
  children: ReactNode;
};

/** The one link of an entrance. Its words say what a touch does, and all of the land can be touched. */
export function Enter({ href, grows, children }: Props) {
  const link = useRef<HTMLSpanElement>(null);
  const setOut = () => {
    const land = link.current!.closest("[data-entrance]")!, title = land.querySelector("h2")!;
    depart({ to: grows!, from: "panorama", box: land.getBoundingClientRect(), words: { over: land.querySelector("[data-over]")!.getBoundingClientRect(), title: title.getBoundingClientRect(), size: Number.parseFloat(getComputedStyle(title).fontSize) } });
  };
  return <span ref={link} className={styles.enter}><Action href={href} line onNavigate={grows ? setOut : undefined}>{children}</Action></span>;
}
