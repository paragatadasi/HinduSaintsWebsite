"use client";

import { PageLink } from "@/components/actions/page-link";
import { Thumb } from "@/components/pictures/thumb";
import { savesData } from "@/lib/design/saves-data";
import type { Name } from "@/lib/library/records";
import { find, prepare } from "@/lib/library/search";
import styles from "./search-bar.module.css";

/** Brings all names once, and finds among them as the search page does (lib/library/search.ts). */
export async function openShelf() {
  const answer = await fetch(savesData() ? "/search/names" : "/search/faces");
  if (!answer.ok) throw new Error(`The names did not come: ${answer.status}`);
  const shelf = prepare((await answer.json()) as Name[]);
  return (question: string) => find(shelf, question, Infinity);
}

type Props = {
  found: Name[];
  /** The one the arrow keys have chosen. */
  at: number;
  idOf: (index: number) => string;
  onOpen: (index: number, href: string) => void;
};

/** The names that fit, each as the way to its page. */
export function Rows({ found, at, idOf, onOpen }: Props) {
  // An <option> cannot be a link, and these can be opened in a new tab.
  /* oxlint-disable jsx-a11y/prefer-tag-over-role */
  return found.map(({ href, title, over, ground, picture, portrait }, index) => (
    <PageLink later key={href} id={idOf(index)} href={href} role="option" tabIndex={-1} aria-selected={index === at} className={styles.row} onClick={() => onOpen(index, href)}>
      {ground && <Thumb ground={ground} picture={picture} portrait={portrait} sizes="3rem" className={styles.face} />}
      <span className={styles.name}><span className="type-action">{title}</span> <span className="type-small quiet">{over}</span></span>
    </PageLink>
  ));
}
