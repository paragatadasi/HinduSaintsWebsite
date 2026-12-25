"use client";

import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Action } from "@/components/actions/action";
import { Choices } from "@/components/actions/choices";
import { PageLink } from "@/components/actions/page-link";
import { Save } from "@/components/actions/save";
import { cameFromHere } from "@/components/frame/keeps-focus";
import { Icon } from "@/components/icon";
import { useNamedDeck } from "@/components/movement/use-deck";
import { SourceLine } from "@/components/reading/source-line";
import { vars } from "@/lib/design/vars";
import type { Ground, Words } from "@/lib/library/schema";
import styles from "./room.module.css";

type Props = {
  saint: { slug: string; name: string; href: Route };
  words: Words[];
  ground: Ground;
  /** Width of the paintings divided by their height, and what the eye rests on in them (lib/design/sitting.ts). */
  ratio: number;
  rest: number;
  scenes: Array<{ name: string; picture: ReactNode; lights: Array<{ x: number; y: number }>; shade: number }>;
  /** Nobody floats here if the saint sits in the painting. */
  face?: ReactNode;
  /** Nothing to read, only a face and its name. So the painting is open from the start. */
  open: boolean;
  /** The name, and whatever else there is to say when the library has no words of the saint. */
  children: ReactNode;
};

/**
 * Sitting with somebody. In silence the words go and the water stays. A touch on the water brings the words back, and
 * "Return" leads to where somebody came from.
 */
export function Room({ saint: { slug, name, href }, words, ground, ratio, rest, scenes, face, open, children }: Props) {
  const router = useRouter();
  const [silent, setSilent] = useState(false);
  const [time, setTime] = useState(scenes[0].name);
  const { index, turn } = useNamedDeck(Array.from({ length: Math.max(words.length, 1) }, (_, place) => `words-${place + 1}`));
  const wayIn = useRef<HTMLButtonElement>(null);
  const wayOut = useRef<HTMLAnchorElement>(null);
  const said = words[index];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Otherwise the browser takes the key as well, and stops the page that is about to come.
      event.preventDefault();
      if (!event.repeat) wayOut.current?.click();
    };
    addEventListener("keydown", onKeyDown);
    return () => {
      removeEventListener("keydown", onKeyDown);
      // Whoever comes again is greeted with the words.
      setSilent(false);
    };
  }, []);

  // An iPhone paints the strips above and below the page in the colour of the page. In a room they belong to the room.
  useLayoutEffect(() => {
    document.body.dataset.ground = ground;
    return () => {
      delete document.body.dataset.ground;
    };
  }, [ground]);

  /** Into silence, or out of it. The keyboard goes along to what is there now. */
  const hush = (into: boolean) => {
    flushSync(() => setSilent(into));
    (into ? wayOut : wayIn).current?.focus({ preventScroll: true });
  };

  /** Back to where somebody came from. The link itself leads to the saint, for everybody who came here directly. */
  const goBack = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || !cameFromHere()) return;
    event.preventDefault();
    // The address goes ahead of the page. Whoever presses twice still leaves only once.
    if (location.pathname === `/sit/${slug}`) router.back();
  };

  return (
    <div
      className={styles.room}
      data-ground={ground}
      data-silent={silent || undefined}
      data-open={open || undefined}
      data-present={!face || undefined}
    >
      <div className={styles.scene} style={vars({ "--shade": scenes.find(({ name: scene }) => scene === time)!.shade })}>
        <div className={styles.painting} style={vars({ "--ratio": ratio, "--rest": rest })}>
          {scenes.map(({ name: scene, picture, lights }) => (
            <div key={scene} className={styles.time} data-now={scene === time || undefined} aria-hidden={scene !== time}>
              {picture}
              {lights.map(({ x, y }) => <span key={x} className={styles.light} style={vars({ "--x": x, "--y": y })} />)}
            </div>
          ))}
        </div>
      </div>

      <div className={`page-wide type-action ${styles.bar}`} inert={silent}>
        <PageLink href={href} onClick={goBack} className={styles.close} aria-label="Return" title="Return"><Icon name="close" /></PageLink>
        <PageLink href={href} className={styles.name}>{name}</PageLink>
        <button ref={wayIn} type="button" className={styles.hush} onClick={() => hush(true)}><Icon name="lotus" />Sit in silence</button>
      </div>

      <div className={`page ${styles.sitting}`}>
        {face}
        <div className={styles.fold} inert={silent}>
          <div key={index} className={styles.words}>
            {!face && <Icon name="lotus" />}
            {said ? (
              <>
                <blockquote className={voiceOf(said.text)}>{`“${said.text}”`.split("\n").map((line) => <p key={line}>{line}</p>)}</blockquote>
                <h1 className="type-name accent">{name}</h1>
                <SourceLine source={said.source} />
                <div className={styles.actions}>
                  <Save item={{ href: `/sit/${slug}#words-${index + 1}`, title: name, kind: "Words", words: said.text }} />
                  {words.length > 1 && <Action arrow="right" onClick={() => turn(1)}>Another saying</Action>}
                </div>
              </>
            ) : children}
          </div>
        </div>
      </div>

      <div className={`page ${styles.times}`} inert={silent}>
        {scenes.length > 1 && <Choices label="Time of day" options={scenes.map(({ name: value }) => ({ label: value, value }))} chosen={time} onChoose={setTime} />}
      </div>

      {silent && <button type="button" className={styles.water} aria-label="Leave the silence" onClick={() => hush(false)} />}
      <PageLink ref={wayOut} href={href} onClick={goBack} className={`type-action ${styles.return}`} inert={!silent}>Return</PageLink>
    </div>
  );
}

/** The fewer the words, the larger they are. The lines of a verse need room to stay whole. */
const voiceOf = (words: string) => (words.length > 130 || words.includes("\n") ? "type-heading" : words.length > 70 ? "type-chapter" : "type-title");
