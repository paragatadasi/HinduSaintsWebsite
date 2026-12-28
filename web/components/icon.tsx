/**
 * All drawings the interface uses. They are one line thick at every size and take the colour of the text around them.
 * Georgia has no arrows, so arrows are drawn too. Never write one as a character.
 */
import type { ReactNode } from "react";
import styles from "./icon.module.css";

type Drawing = { box: string; draw: ReactNode; filled?: boolean };

const DRAWINGS = {
  "arrow-right": { box: "0 0 42 18", draw: <path d="M1 9H40M31 1l9 8-9 8" /> },
  "arrow-left": { box: "0 0 42 18", draw: <path d="M41 9H2M11 1L2 9l9 8" /> },
  "chevron-left": { box: "0 0 9 16", draw: <path d="M8 1L1 8l7 7" /> },
  "chevron-right": { box: "0 0 9 16", draw: <path d="M1 1l7 7-7 7" /> },
  "arrow-down": { box: "0 0 14 20", draw: <path d="M7 1v17M1.5 12.5L7 18l5.5-5.5" /> },
  "arrow-out": { box: "0 0 16 16", draw: <path d="M3 13L13 3M5 3h8v8" /> },
  check: { box: "0 0 16 16", draw: <path d="M2.5 8.5l3.7 4L13.5 3.5" /> },
  /** The tools of a page (components/actions/page-tools.tsx): to send it on, to copy its address, to say something about it, and to see our post. */
  share: { box: "0 0 24 24", draw: <path d="M13.2 5.1L21 11.5l-7.8 6.4v-3.7c-4.5 0-7.7 1.2-10.2 4.7.6-5.6 4-9.5 10.2-10.1Z" /> },
  link: { box: "0 0 24 24", draw: <path transform="rotate(-45 12 12)" d="M14.6 7.6h2.6a4.4 4.4 0 0 1 0 8.8h-2.6M9.4 16.4H6.8a4.4 4.4 0 0 1 0-8.8h2.6M8.6 12h6.8" /> },
  speech: { box: "0 0 24 24", draw: <path d="M5.1 15.9A8.2 8.2 0 1 1 8.9 19.2L3.6 20.6Z" /> },
  instagram: { box: "0 0 24 24", draw: <><rect x="3.9" y="3.9" width="16.2" height="16.2" rx="4.6" /><circle cx="12" cy="12" r="3.75" /><path d="M16.6 7.4h.01" strokeWidth="2.1" /></> },
  search: { box: "0 0 24 24", draw: <><circle cx="10.5" cy="10.5" r="7.5" /><path d="M16 16l6 6" /></> },
  bookmark: { box: "0 0 24 24", draw: <path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4.5L5 21Z" /> },
  "bookmark-filled": { box: "0 0 24 24", filled: true, draw: <path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4.5L5 21Z" /> },
  play: { box: "0 0 16 16", filled: true, draw: <path d="M3 1l12 7-12 7Z" /> },
  close: { box: "0 0 16 16", draw: <path d="M2 2l12 12M14 2L2 14" /> },
  again: { box: "0 0 24 24", draw: <path d="M4 4v6h6M4.6 9.6A8.5 8.5 0 1 1 3.5 14" /> },
  plus: { box: "0 0 16 16", draw: <path d="M8 2v12M2 8h12" /> },
  life: { box: "0 0 48 48", draw: <path d="M24 7C15 16 15 26 24 33C33 26 33 16 24 7ZM17 18L9 14C8 27 16 32 24 33M31 18L39 14C40 27 32 32 24 33M10 24L3 22Q5 37 24 36Q43 37 45 22L38 24M15 40Q24 38 33 40M24 16V31" /> },
  connections: { box: "0 0 48 48", draw: <><circle cx="24" cy="24" r="6" /><circle cx="24" cy="6" r="3.3" /><circle cx="8" cy="18" r="3.3" /><circle cx="13" cy="38" r="3.3" /><circle cx="35" cy="38" r="3.3" /><circle cx="40" cy="18" r="3.3" /><path d="M24 10v8M11 19l7 3M15 35l5-6M33 35l-5-6M37 19l-7 3M27 7q9 2 12 8M40 22q0 7-4 12M32 40q-8 3-16 0M11 34q-3-4-3-12M10 15q2-6 11-8" /></> },
  places: { box: "0 0 48 48", draw: <><circle cx="24" cy="24" r="17" /><path d="M7 24h34M11 14q13 5 26 0M11 34q13-5 26 0M24 7c-12 6-12 28 0 34M24 7c12 6 12 28 0 34M24 7v34" /></> },
  stories: { box: "0 0 48 48", draw: <path d="M24 16C17 12 12 10 5 10V33Q16 32 24 38Q32 32 43 33V10Q33 10 24 16V38M10 16L19 19M10 21L19 24M10 26L19 29M38 16L29 19M38 21L29 24M38 26L29 29M24 9V4M18 10L16 7M30 10L32 7" /> },
  experiences: { box: "0 0 48 48", draw: <>{Array.from({ length: 9 }, (_, index) => <circle key={index} cx="24" cy="8" r="4" transform={`rotate(${index * 40} 24 24)`} />)}<path d="M24 16Q25 23 32 24Q25 25 24 32Q23 25 16 24Q23 23 24 16Z" /></> },
  saint: { box: "0 0 48 48", draw: <><circle cx="24" cy="15" r="4.6" /><path d="M12.6 17.5A11.6 11.6 0 1 1 35.4 17.5M24 21.6C18.6 21.6 16.2 25 15.4 31.4M24 21.6C29.4 21.6 31.8 25 32.6 31.4M15.4 31.4C9.6 32.6 6.4 35 6 38.4C13 41.6 35 41.6 42 38.4C41.6 35 38.4 32.6 32.6 31.4M15.4 31.4C18.4 34.6 21.4 35.8 24 35.8C26.6 35.8 29.6 34.6 32.6 31.4" /></> },
  temple: { box: "0 0 48 48", draw: <path d="M6 39H41M14 39Q14 29 24 26Q34 29 34 39M9 35V19H39V35M5 19H43L38 16H10ZM13 16Q12 10 24 6Q36 10 35 16M24 6V3M7 18V11M41 18V11M19 22H29M12 25V31M36 25V31" /> },
  lamp: { box: "0 0 48 48", draw: <path d="M7 32Q24 38 41 32Q24 45 7 32M14 40H34M25 29C6 27 26 14 22 5C29 8 32 14 30 18Q34 16 34 13C40 23 32 28 25 29ZM25 29C17 24 26 21 25 17Q31 22 25 29ZM9 13L12 16M16 8L17 11M39 22L42 21M7 24H11" /> },
  /** The three hours of a painted place (app/sit/). */
  dawn: { box: "0 0 32 32", draw: <><circle cx="16" cy="16" r="7" /><path d="M16 1v5M16 26v5M1 16h5M26 16h5M5 5l4 4M23 23l4 4M5 27l4-4M23 9l4-4" /></> },
  dusk: { box: "0 0 32 32", draw: <path d="M6 19a10 10 0 0 1 20 0M2 19h28M7 24h18M12 29h8M16 1v4M3 7l2 2M29 7l-2 2" /> },
  night: { box: "0 0 32 32", draw: <path d="M14 3a13 13 0 1 0 15 16A12 12 0 0 1 14 3ZM23 3q0 6-5 6 5 0 5 6 0-6 5-6-5 0-5-6Z" /> },
  sun: { box: "0 0 24 24", draw: <><circle cx="12" cy="12" r="5.2" /><path d="M12 4.4L12 1.2M14.9 5L16.1 2M17.4 6.6L19.6 4.4M19 9.1L22 7.9M19.6 12L22.8 12M19 14.9L22 16.1M17.4 17.4L19.6 19.6M14.9 19L16.1 22M12 19.6L12 22.8M9.1 19L7.9 22M6.6 17.4L4.4 19.6M5 14.9L2 16.1M4.4 12L1.2 12M5 9.1L2 7.9M6.6 6.6L4.4 4.4M9.1 5L7.9 2" /></> },
  /** The ornament above words somebody said, and on a cover without a portrait. */
  lotus: { box: "-54 -29 108 57", draw: <><path d="M0 16V-21M0 16Q-15 -1 0 -25Q15 -1 0 16ZM0 16Q-2 1 -21 -7Q-21 7 0 16ZM0 16Q2 1 21 -7Q21 7 0 16ZM0 16Q15 6 30 9Q14 20 0 16ZM0 16Q-15 6 -30 9Q-14 20 0 16ZM34 14h18m-86 0h-18" /><circle cy="23" r="1.5" fill="currentColor" /></> },
  /** The same flower alone, small, beside words. */
  flower: { box: "-31 -27 62 46", draw: <path d="M0 16V-21M0 16Q-15 -1 0 -25Q15 -1 0 16ZM0 16Q-2 1 -21 -7Q-21 7 0 16ZM0 16Q2 1 21 -7Q21 7 0 16ZM0 16Q15 6 30 9Q14 20 0 16ZM0 16Q-15 6 -30 9Q-14 20 0 16Z" /> }
} satisfies Record<string, Drawing>;

export type IconName = keyof typeof DRAWINGS;

/**
 * A drawing rarely speaks for itself. What it means stands beside it, or in the label of the button around it. Only where
 * it adds something to the words, it has a `label` of its own.
 */
export function Icon({ name, label }: { name: IconName; label?: string }) {
  const { box, draw, filled }: Drawing = DRAWINGS[name];
  return <svg className={styles.icon} data-name={name} data-filled={filled} viewBox={box} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>{draw}</svg>;
}
