"use client";

import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { Save } from "@/components/actions/save";
import { cameFromHere } from "@/components/frame/keeps-focus";
import { Icon } from "@/components/icon";
import { useNamedDeck } from "@/components/movement/use-deck";
import { SourceLine } from "@/components/reading/source-line";
import { voiceOf, voiceOfName } from "@/lib/design/sitting";
import type { Words } from "@/lib/library/schema";
import { Hours } from "./hours";
import { Painting, type Painted } from "./painting";
import styles from "./room.module.css";

type Props = {
  saint: { slug: string; name: string; href: Route };
  words: Words[];
  photograph: ReactNode;
  /** A painted place to step into (lib/design/sitting.ts). */
  place?: Painted;
  /** What else there is to say when the library has no words of the saint. */
  children: ReactNode;
};

/** Stands in the address behind the words, so a link can lead into the painting. */
const INSIDE = "step-inside";

/**
 * Sitting with somebody. The Darshan is an open page, their words on one side and their photograph on the other. Step Inside
 * puts a painted place behind the same words. In silence everything goes but the picture, and a touch brings it back.
 */
export function Room({ saint: { slug, name, href }, words, photograph, place, children }: Props) {
  const router = useRouter();
  const [inside, setInside] = useState(false);
  const [silent, setSilent] = useState(false);
  const [open, setOpen] = useState<number>();
  const [found, setFound] = useState<readonly number[]>([]);
  const [hour, setHour] = useState(0);
  /** The paintings somebody has reached for. They are large, so no other one is fetched. */
  const [wanted, setWanted] = useState<readonly number[]>([]);
  const { index, turn } = useNamedDeck(Array.from({ length: Math.max(words.length, 1) }, (_, at) => `words-${at + 1}`), 0, {
    beside: () => (inside ? INSIDE : undefined),
    onAsked: (value) => step(value === INSIDE)
  });
  const wayOut = useRef<HTMLAnchorElement>(null);
  const wayIn = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const cue = useRef<HTMLButtonElement>(null);
  const said = words[index];
  const passage = inside && open !== undefined ? place?.passages[open] : undefined;
  const ground = inside ? "teal" : "paper";

  const reach = (...hours: number[]) => setWanted((before) => (hours.every((one) => before.includes(one)) ? before : [...new Set([...before, ...hours])]));
  const step = (into: boolean) => {
    if (into && !place) return;
    if (into) reach(Math.floor(hour), Math.ceil(hour));
    setInside(into);
  };
  const shine = (to: number) => {
    reach(Math.floor(to), Math.ceil(to));
    setHour(to);
  };
  const read = (which?: number) => {
    setOpen(which);
    if (which !== undefined) setFound((before) => (before.includes(which) ? before : [...before, which]));
  };
  /** The next light nobody has touched yet, and after the last one round again. */
  const readNext = () => {
    const all = place!.passages.map((_, at) => at);
    read(all.find((at) => !found.includes(at)) ?? ((open ?? -1) + 1) % all.length);
  };
  const close = () => {
    flushSync(() => read(undefined));
    cue.current?.focus({ preventScroll: true });
  };
  /** Into silence, or out of it. The keyboard goes along to what is there now. */
  const hush = (into: boolean) => {
    flushSync(() => setSilent(into));
    scrollTo({ top: 0, behavior: "instant" });
    (into ? back : wayIn).current?.focus({ preventScroll: true });
  };

  const onEscape = useEffectEvent(() => {
    if (silent) hush(false);
    else if (passage) close();
    else wayOut.current?.click();
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Otherwise the browser takes the key as well, and stops the page that is about to come.
      event.preventDefault();
      if (!event.repeat) onEscape();
    };
    addEventListener("keydown", onKeyDown);
    return () => {
      removeEventListener("keydown", onKeyDown);
      // Whoever comes again is greeted with the words. The way back leads into the painting, if it was left from there.
      setSilent(false);
      setInside(false);
    };
  }, []);

  // An iPhone paints the strips above and below the page in the colour of the page. In a room they belong to the room.
  useLayoutEffect(() => {
    document.body.dataset.ground = ground;
    return () => {
      delete document.body.dataset.ground;
    };
  }, [ground]);

  /** Back to where somebody came from. The link itself leads to the saint, for everybody who came here directly. */
  const goBack = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || !cameFromHere()) return;
    event.preventDefault();
    // The address goes ahead of the page. Whoever presses twice still leaves only once.
    if (location.pathname === `/sit/${slug}`) router.back();
  };

  return (
    <div className={styles.room} data-ground={ground} data-inside={inside || undefined} data-silent={silent || undefined} data-place={place && true}>
      <div className={styles.photograph}>{photograph}</div>

      <div className={`type-action ${styles.bar}`} inert={silent}>
        <PageLink ref={wayOut} href={href} onClick={goBack} className={styles.close} aria-label="Close" title="Close"><Icon name="close" /></PageLink>
        <PageLink href={href} className={styles.name}>{name}</PageLink>
        <button ref={wayIn} type="button" className={styles.hush} onClick={() => hush(true)}><Icon name="lotus" />Sit in silence</button>
      </div>

      {place && (
        <fieldset className={`type-action ${styles.ways}`} aria-label={`Two ways to sit with ${name}`} inert={silent}>
          <button type="button" aria-pressed={!inside} onClick={() => step(false)}>The Darshan</button>
          <button type="button" aria-pressed={inside} onPointerEnter={() => reach(0)} onFocus={() => reach(0)} onClick={() => { read(undefined); step(true); }}>Step Inside</button>
        </fieldset>
      )}

      {place && wanted.length > 0 && <Painting place={place} wanted={wanted} hour={hour} inside={inside} silent={silent} open={open} onOpen={read} cue={cue} />}

      <div className={styles.words} inert={silent} aria-live="polite">
        {passage ? (
          <div key={passage.title} className={styles.passage}>
            <h2 className="type-title">{passage.title}</h2>
            <p className="type-body">{passage.text}</p>
            <div className={styles.follow}>
              <Action href={passage.link.href} tone="accent" line>{passage.link.words}</Action>
              <button type="button" className="type-action" onClick={close}><Icon name="close" />Back to the quote</button>
            </div>
          </div>
        ) : (
          <div key={index} className={styles.said}>
            {said && <blockquote className={voiceOf(said.text)}>{said.text.split("\n").map((line) => <p key={line}>{line}</p>)}</blockquote>}
            <h1 className={said ? "type-name" : voiceOfName(name)}><PageLink href={href}>{name}</PageLink></h1>
            {said ? <SourceLine source={said.source} /> : children}
            {said && <Save item={{ href: `/sit/${slug}#words-${index + 1}`, title: name, kind: "Words", words: said.text }} />}
            {words.length > 1 && <Action arrow="right" onClick={() => turn(1)}>Another saying</Action>}
          </div>
        )}
      </div>

      <div className={`type-action ${styles.foot}`} inert={silent}>
        <PageLink href="/experiences/lotus-pond"><Icon name="lotus" />The Lotus Pond</PageLink>
        {inside && place!.passages.length > 0 && (
          <button ref={cue} type="button" onClick={readNext}>
            <span className={styles.dots} aria-hidden>{place!.passages.map(({ title }, at) => <i key={title} data-found={found.includes(at) || undefined} />)}</span>
            Explore the painting
          </button>
        )}
      </div>
      {inside && <Hours over={place!.name} hour={hour} onReach={reach} onChange={shine} silent={silent} />}

      {silent && <button ref={back} type="button" className={`type-action ${styles.return}`} onClick={() => hush(false)}><span><Icon name="lotus" />Return</span></button>}
    </div>
  );
}
