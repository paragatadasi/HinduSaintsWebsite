"use client";

import type { ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { useDeck } from "@/components/movement/use-deck";
import { vars } from "@/lib/design/vars";
import styles from "./voices.module.css";

type Voice = {
  key: string;
  name: string;
  href: string;
  /** The portrait in one ink, for its place on the wheel. */
  print: ReactNode;
  /** The same portrait as it is, for the front. */
  portrait: ReactNode;
  words: ReactNode;
};

/**
 * Four portraits on a wheel. The one in front is larger, and beside it stands what this saint said. The wheel turns when
 * somebody asks for the next saint or touches a portrait. The one in front opens the profile.
 */
export function Voices({ voices }: { voices: Voice[] }) {
  const { at, index, turn, turnTo } = useDeck(voices.length);
  return (
    <div className={styles.voices}>
      <ul className={styles.wheel} style={vars({ "--at": at })}>
        {voices.map(({ key, name, href, print, portrait }, position) => {
          const front = position === index;
          return (
            <li key={key} className={styles.place} style={vars({ "--i": position })} data-front={front}>
              <PageLink href={href} className={styles.face} aria-label={name} inert={!front}>
                <span className={styles.picture}>{print}</span>
                <span className={styles.picture}>{portrait}</span>
              </PageLink>
              {!front && <button type="button" className={styles.forward} tabIndex={-1} aria-label={`Bring ${name} forward`} onClick={() => turnTo(position)} />}
            </li>
          );
        })}
      </ul>
      <div className={styles.words}>
        <div className={styles.quotes} aria-live="polite">
          {voices.map(({ key, words }, position) => <div key={key} data-front={position === index}>{words}</div>)}
        </div>
        <Action arrow="right" onClick={() => turn(1)}>Next saint</Action>
      </div>
    </div>
  );
}
