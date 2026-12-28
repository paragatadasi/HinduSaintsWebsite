"use client";

import clsx from "clsx";
import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { arriveAt, type Departure } from "@/components/landscape/departure";
import { Cuts, Grain, Stars } from "@/components/landscape/marks";
import { keepInAddress } from "@/lib/address";
import { scenesOf, TALL, walkOf } from "@/lib/design/pilgrimages";
import { vars } from "@/lib/design/vars";
import { pauseAt } from "@/lib/journey";
import type { Picture } from "@/lib/library/schema";
import { SceneView } from "./scene-view";
import { Thread } from "./thread";
import styles from "./walk.module.css";
import { setOut, type Walker } from "./walker";

/** One page of a walk: the opening, a stop, or the last page, which leads back to the first stop. */
export type Page = {
  /** Its name in the address. The opening has none, because it is the page itself. */
  slug?: string;
  /** 1, 2, 3 … Only the stops have one. */
  number?: number;
  title: string;
  /** Its picture on the thread. The last page has a lotus. */
  coin?: Picture;
  /** What is written there, and what stands below it. */
  words: ReactNode;
  foot?: ReactNode;
  /** The tools of the page, on its opening. On a laptop they stand at the end of the first line, on a phone beside "Read more". */
  tools?: ReactNode;
};

type Props = {
  slug: string;
  title: string;
  pages: Page[];
  /** Everything that is drawn on the way, by its address. */
  pictures: Record<string, Picture>;
};

/** The keyboard goes on from the way onward, or from the name of the place somebody asked for in a text. */
type Goal = "onward" | "title";

const watchShape = (changed: () => void) => {
  const shape = matchMedia(TALL);
  shape.addEventListener("change", changed);
  return () => shape.removeEventListener("change", changed);
};

/**
 * One long walk through a painted land. The page is scrolled as every page is, and the stage stays in the window meanwhile, so a
 * wheel, a finger, a key and a button all lead along the same road (./walker.ts). Each stop has its own address.
 */
export function Walk({ slug, title, pages, pictures }: Props) {
  const scenes = useMemo(() => scenesOf(slug), [slug]), last = pages.length - 1, { called, high, beside } = walkOf(slug);
  const [place, setPlace] = useState(0);
  /** The scenes that are there. Whoever walks on finds the next one painted already. */
  const [near, setNear] = useState([0]);
  /** Whose words lie open over the picture, on a phone. */
  const [open, setOpen] = useState<number>();
  /** The first scene is drawn for this shape of window. While the page grows out of a window of the other one, both are there. */
  const tall = useSyncExternalStore(watchShape, () => matchMedia(TALL).matches, () => undefined);
  const [both, setBoth] = useState(false);

  const road = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), onward = useRef<HTMLAnchorElement>(null);
  const walker = useRef<Walker>(undefined), from = useRef<{ departure?: Departure; at: number }>(undefined), left = useRef<{ hash: string; y: number }>(undefined), goal = useRef<Goal>(undefined);
  // The server may send the same page a second time while somebody arrives. Only another way begins anew.
  const way = pages.map((page) => page.slug ?? "").join(" "), names = useMemo(() => way.split(" "), [way]);
  const named = useCallback((hash: string) => names.findIndex((name) => name && `#${name}` === hash), [names]);
  const shown = useRef(0);

  useLayoutEffect(() => {
    const around = (at: number, ahead: number) => scenes.map((_, index) => index).filter((index) => index >= at - 1 && index <= at + ahead);
    const add = (wanted: number[]) => setNear((now) => (wanted.every((one) => now.includes(one)) ? now : [...new Set([...now, ...wanted])].sort((a, b) => a - b)));
    const made = setOut({
      road: road.current!, stage: stage.current!, view: view.current!, world: world.current!, slug,
      onPlace: (at) => {
        shown.current = at;
        setPlace(at);
        setOpen(undefined);
        // Somebody who opens the page sees its first scene before anything else is fetched.
        startTransition(() => add(at ? around(at, 1) : [0]));
      },
      onNear: (at) => startTransition(() => add(around(at, 1))),
      onFar: (at) => flushSync(() => add(around(at, 1))),
      onRest: (at) => {
        const wanted = around(at, 2);
        startTransition(() => {
          setNear((now) => (now.join() === wanted.join() ? now : wanted));
          setBoth(false);
        });
      },
      onFold: () => setOpen(undefined),
      onOpen: (at) => flushSync(() => setOpen(at)),
      onArrive: (at) => {
        const want = goal.current;
        goal.current = undefined;
        // The way onward from here is only there in the next frame.
        if (want) requestAnimationFrame(() => {
          const words = stage.current?.querySelectorAll<HTMLElement>("[data-words]")[at];
          (want === "title" ? words?.querySelector("h2") : onward.current ?? words?.querySelector<HTMLElement>("[data-foot] a"))?.focus({ preventScroll: true });
        });
      }
    });
    walker.current = made;

    const { hash } = location, asked = named(hash);
    if (left.current && hash && hash === left.current.hash) made.back(left.current.y);
    else if (asked > 0) made.start(asked);
    left.current = undefined;

    // Next brings a new page to its top after this. In the frame that follows, somebody arrives. React may set all of this up twice.
    const again = from.current && performance.now() - from.current.at < 500 ? from.current.departure : undefined, departure = arriveAt(slug) ?? again;
    from.current = { departure, at: performance.now() };
    if (departure) setBoth((departure.from === "arch" || departure.box.width < 720) !== matchMedia(TALL).matches);
    const arrival = asked > 0 ? 0 : requestAnimationFrame(() => made.arrive(departure));
    return () => {
      cancelAnimationFrame(arrival);
      walker.current = undefined;
      const y = made.end(), name = names[shown.current];
      left.current = { hash: name && `#${name}`, y };
    };
  }, [named, names, scenes, slug]);

  useLayoutEffect(() => {
    walker.current?.refit();
  }, [near, tall, both]);

  // The stop stands in the address, once somebody stays: Safari refuses the hundredth change within half a minute.
  useEffect(() => {
    const name = names[place], page = location.pathname;
    const settled = setTimeout(() => {
      if (location.pathname !== page) return;
      if (location.hash !== (name && `#${name}`)) keepInAddress(name || undefined);
      if (name) pauseAt(slug, name);
    }, 400);
    return () => clearTimeout(settled);
  }, [names, place, slug]);

  useEffect(() => {
    const look = () => {
      const asked = named(location.hash);
      if (asked > 0) walker.current?.go(asked);
    };
    addEventListener("hashchange", look);
    return () => removeEventListener("hashchange", look);
  }, [named]);

  /** Every way to a stop is a plain link to its address: a coin, the way onward, a name in a text. */
  const follow = (event: MouseEvent<HTMLElement>) => {
    const stop = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (event.detail && walker.current?.dragged()) return stop();
    const link = (event.target as Element).closest("a"), to = link?.pathname === location.pathname ? named(link.hash) : -1;
    if (!link || to < 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    stop();
    goal.current = link.closest("[data-text]") ? "title" : link.closest("[data-foot]") || (link === onward.current && to === last) ? "onward" : undefined;
    walker.current?.go(to);
  };

  const readOn = (at: number) => {
    if (tall) setOpen(open === at ? undefined : at);
    else walker.current?.readOn(at);
  };

  return (
    <article
      ref={road}
      className={styles.road}
      aria-label={title}
      style={vars({ "--places": last, "--land": high, "--beside": beside })}
      onClickCapture={follow}
    >
      {pages.map(({ slug: name }, index) => name && <span key={name} id={name} className={styles.mark} style={vars({ "--place": index })} data-mark />)}
      <div ref={stage} className={styles.stage} data-ground="paper">
        <div ref={view} className={styles.view}>
          <div ref={world} className={styles.world} aria-hidden="true">
            <span className={styles.sky} style={vars({ "--above": scenes[0].sky[0], "--below": scenes[0].sky[1] })} data-sky />
            <span className={styles.sky} data-sky />
            <span className={styles.lines} data-lines><Cuts /></span>
            <span className={styles.night} data-night><Stars /></span>
            {near.map((index) => (
              <SceneView key={index} index={index} scene={scenes[index]} gate={index === 0 || index === last} shape={both ? "both" : tall === undefined ? undefined : tall ? "tall" : "wide"} pictures={pictures} />
            ))}
            <Grain />
          </div>
          {pages.map(({ slug: name = "", words, foot, tools }, index) => (
            <section
              key={name}
              className={clsx(styles.words, index === 0 && styles.opening, index === last && styles.closing)}
              data-words
              data-ground={scenes[index].ground}
              data-open={open === index || undefined}
              style={vars({ "--above": scenes[index].sky[0], "--below": scenes[index].sky[1] })}
              inert={index > 0}
            >
              <div className={styles.frame}><div className={styles.text} data-text>{words}</div></div>
              <div className={styles.foot} data-foot>
                <button type="button" className={`type-body accent ${styles.more}`} aria-expanded={tall ? open === index : undefined} onClick={() => readOn(index)}>
                  <em>{open === index ? "Show less" : "Read more"}</em><Icon name="plus" />
                </button>
                {tools && <div className={styles.tools}>{tools}</div>}
                {foot}
              </div>
            </section>
          ))}
        </div>
        {place > 0 && place < last && (
          <PageLink ref={onward} href={`#${pages[place + 1].slug}`} className={`type-action ${styles.next}`} data-ground="paper" aria-label={`Next stop: ${pages[place + 1].title}`}>
            <span>Next<span className={styles.stop}> stop</span></span><Icon name="arrow-right" />
          </PageLink>
        )}
        <Thread called={called} pages={pages} place={place} onStep={(by) => walker.current?.go(place + by)} />
        <p className="unseen" aria-live="polite">{pages[place].title}</p>
      </div>
    </article>
  );
}
