"use client";

import clsx from "clsx";
import Image from "next/image";
import { memo, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { IconButton } from "@/components/actions/icon-button";
import { markPage } from "@/lib/design/mark-page";
import { vars } from "@/lib/design/vars";
import { widthsOf } from "@/lib/design/widths";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import { isLarge, pageFor } from "./page-turning";
import { isEnlarged, pulledDown } from "./pulled-down";
import styles from "./slides-view.module.css";
import { stepBack, stepOf } from "./step";

type Props = {
  /** Its step on the way back (step.ts). */
  name: string;
  /** What these pages are. Read aloud when they open. */
  label: string;
  slides: PictureRecord[];
  /** The page that was touched. */
  start: number;
  /** It was opened with the keyboard. As long as somebody goes on with it, a line shows where they are. Safari would draw it after a touch, too. */
  byKey: boolean;
  /** Where this page lies on the page below. It is brought into sight if it has to be. */
  inRow: (index: number) => HTMLElement;
  /** Only the first page lies there, as a cover of this width (as in the `sizes` of an <img>). Every page goes back into it. */
  cover?: string;
  onClosed: (at: number) => void;
};

/** How wide a page is in the row. The same file stands in here until the large one has come. */
export const SMALL = "(width < 720px) 28vw, 11.5rem";
/** As wide as a phone, or as high as a window. Few windows are higher than 900. */
const LARGE = "(width < 720px) 100vw, 36rem";

/** Milliseconds without a movement. Then the pages have come to rest. */
const REST = 120;
/** Whoever goes further than so many pages at once is there at once. */
const FAR = 3;

const two = (value: number) => String(value).padStart(2, "0");
const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The pages of a post over the whole screen. The one that was touched grows out of its place in the row, and the one that
 * was read last goes back into its own. A finger pulls them like everything else on the device.
 */
export function SlidesView({ name, label, slides, start, byKey, inRow, cover, onClosed }: Props) {
  const view = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  /** The page in the middle, and the one where the pages came to rest: only what somebody stays with is loaded. */
  const [at, setAt] = useState(start);
  const [rest, setRest] = useState(start);
  const [come, setCome] = useState<ReadonlySet<number>>(() => new Set());
  /** Read aloud after a button or a key. */
  const [said, setSaid] = useState("");
  /** Where the pages are going at the moment. Two quick touches lead two pages on. */
  const goal = useRef(start);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The page of the row whose place is empty, because it is up here. */
  const away = useRef<HTMLElement>(undefined);
  /** It is on its way back into the row, or was taken away together with its page. */
  const leaves = useRef(false);
  const last = slides.length - 1;

  const widthOf = () => (strip.current!.firstElementChild as HTMLElement).offsetWidth;

  const goTo = (index: number, behavior: ScrollBehavior) => strip.current!.scrollTo({ left: index * widthOf(), behavior });

  const giveBack = () => {
    away.current?.removeAttribute("data-away");
    away.current = undefined;
  };

  /** Makes this page as small as it lies in the row, right over its place there. */
  const layDown = (index: number) => {
    const dialog = view.current!, small = inRow(index), { left, top, width, height } = small.getBoundingClientRect();
    goTo(index, "instant");
    dialog.style.setProperty("--x", `${left + (width - dialog.clientWidth) / 2}px`);
    dialog.style.setProperty("--y", `${top + (height - dialog.clientHeight) / 2}px`);
    dialog.style.setProperty("--small", `${width / widthOf()}`);
    dialog.setAttribute("data-small", "");
    giveBack();
    away.current = small;
    const isTheirs = !cover || index === 0;
    small.toggleAttribute("data-away", isTheirs);
    dialog.toggleAttribute("data-fades", !isTheirs);
  };

  const turnTo = (index: number) => {
    if (index === goal.current) return;
    goal.current = index;
    goTo(index, Math.abs(index - at) > FAR || isCalm() ? "instant" : "smooth");
    setSaid(`Page ${index + 1} of ${slides.length}. ${slides[index].alt}`);
  };

  const close = () => {
    const small = away.current;
    // Meanwhile somebody may have left the whole page.
    if (!view.current || !small) return;
    if (!view.current.hasAttribute("data-keys")) {
      small.setAttribute("data-quiet", "");
      small.addEventListener("blur", () => small.removeAttribute("data-quiet"), { once: true });
    }
    view.current.close();
    giveBack();
    small.focus({ preventScroll: true });
    // Somebody may have turned the device meanwhile, and the row lies somewhere else on the page.
    const { top, bottom } = small.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) small.scrollIntoView({ block: "center", behavior: isCalm() ? "instant" : "smooth" });
    onClosed(at);
  };

  /** It goes back into the row, unless the browser has already shown the way back itself. */
  const leave = async (shown = false) => {
    if (leaves.current) return;
    leaves.current = true;
    stepBack(name);
    layDown(at);
    if (!shown) await Promise.allSettled(view.current!.getAnimations({ subtree: true }).map(({ finished }) => finished));
    close();
  };

  const arrive = useEffectEvent(() => {
    const dialog = view.current!, { naturalWidth, naturalHeight } = inRow(start).querySelector("img")!;
    leaves.current = false;
    dialog.toggleAttribute("data-high", naturalWidth / naturalHeight < 0.78);
    dialog.showModal();
    layDown(start);
    // It has been nowhere else yet, so it is that small at once. From there it grows.
    dialog.getAnimations({ subtree: true }).forEach((change) => change.finish());
    dialog.getBoundingClientRect();
    dialog.removeAttribute("data-small");
  });
  const depart = useEffectEvent(() => {
    leaves.current = true;
    giveBack();
  });

  useLayoutEffect(() => {
    const dialog = view.current!, uncover = markPage("data-covered");
    arrive();
    return () => {
      clearTimeout(pause.current);
      depart();
      dialog.close();
      uncover();
    };
  }, []);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    view.current!.setAttribute("data-keys", "");
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key, target } = event, onButton = target instanceof HTMLButtonElement;
    if (key === " " && onButton) return;
    // They would scroll the page below.
    const along = new Map([[" ", event.shiftKey ? "ArrowLeft" : "ArrowRight"], ["PageDown", "ArrowRight"], ["PageUp", "ArrowLeft"], ["ArrowDown", ""], ["ArrowUp", ""]]).get(key);
    const to = pageFor(along ?? key, goal.current, slides.length);
    if (along === undefined && to === undefined) return;
    event.preventDefault();
    if (to !== undefined) turnTo(to);
  });
  const onBack = useEffectEvent((event: PopStateEvent) => void (stepOf(name) === undefined && leave(event.hasUAVisualTransition)));
  const stayAt = useEffectEvent(() => goTo(goal.current, "instant"));
  const onPull = useEffectEvent((by: number) => {
    view.current!.style.setProperty("--pulled", String(by));
    view.current!.setAttribute("data-held", "");
  });
  const onLetGo = useEffectEvent((leaving: boolean) => {
    view.current!.removeAttribute("data-held");
    if (leaving) void leave();
  });

  useEffect(() => {
    const dialog = view.current!, off = new AbortController(), { signal } = off;
    addEventListener("keydown", onKey, { signal });
    addEventListener("popstate", onBack, { signal });
    // A wheel that turns up or down would scroll the page below.
    dialog.addEventListener("wheel", (event) => void (!event.ctrlKey && Math.abs(event.deltaY) > Math.abs(event.deltaX) && event.preventDefault()), { passive: false, signal });
    // Whatever somebody has made larger with two fingers is moved with one, and not turned.
    const look = () => dialog.toggleAttribute("data-enlarged", isEnlarged());
    look();
    visualViewport?.addEventListener("resize", look, { signal });
    pulledDown(strip.current!, { pull: onPull, leave: onLetGo }, signal);
    const size = new ResizeObserver(stayAt);
    size.observe(dialog);
    return () => {
      off.abort();
      size.disconnect();
    };
  }, []);

  const onScroll = () => {
    const now = Math.max(0, Math.min(Math.round(strip.current!.scrollLeft / widthOf()), last));
    setAt(now);
    clearTimeout(pause.current);
    pause.current = setTimeout(() => {
      goal.current = now;
      setRest(now);
    }, REST);
  };

  return (
    <dialog
      ref={view}
      className={styles.view}
      data-ground="paper"
      data-keys={byKey || undefined}
      aria-label={label}
      onPointerDown={({ currentTarget }) => currentTarget.removeAttribute("data-keys")}
      onCancel={(event) => {
        event.preventDefault();
        void leave();
      }}
      onClose={({ currentTarget }) => currentTarget.open || void leave(true)}
    >
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- a touch on the page beside the open one; the keyboard has the arrows */}
      <ul
        ref={strip}
        className={styles.pages}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- whatever scrolls can be reached with the keyboard
        tabIndex={0}
        onScroll={onScroll}
        onClick={({ target }) => {
          const index = [...strip.current!.children].findIndex((page) => page.contains(target as Node));
          if (index >= 0) turnTo(index);
        }}
      >
        {slides.map((slide, index) => <Page key={slide.src} slide={slide} index={index} open={index === at} near={Math.abs(index - rest) <= FAR} large={isLarge(index, rest, come)} below={index === 0 && cover ? cover : SMALL} onCome={setCome} />)}
      </ul>
      <div className={styles.tools}>
        <p className={`type-action ${styles.count}`} aria-hidden="true">{two(at + 1)} <span className="accent">/</span> {two(slides.length)}</p>
        <span className={styles.way} style={vars({ "--at": at, "--count": slides.length })} />
        <IconButton ring icon="arrow-left" label="Previous page" className={styles.back} disabled={at === 0} onClick={() => turnTo(Math.max(goal.current - 1, 0))} />
        <IconButton ring icon="arrow-right" label="Next page" className={styles.on} disabled={at === last} onClick={() => turnTo(Math.min(goal.current + 1, last))} />
        <IconButton icon="close" label="Close" className={styles.close} onClick={() => void leave()} />
      </div>
      <p className="unseen" aria-live="polite">{said}</p>
    </dialog>
  );
}

type PageProps = { slide: PictureRecord; index: number; open: boolean; near: boolean; large: boolean; /** How wide it is on the page below. */ below: string; onCome: Dispatch<SetStateAction<ReadonlySet<number>>> };

/** One page. Below the large picture lies the small one, which is there already. */
const Page = memo(function Page({ slide: { src, alt }, index, open, near, large, below, onCome }: PageProps) {
  const [come, setCome] = useState(false);
  return (
    <li className={styles.place} data-open={open || undefined}>
      <div className={styles.page}>
        <Image src={src} alt={alt} fill sizes={widthsOf(below)} loading={near ? "eager" : "lazy"} decoding="sync" />
        {large && (
          <Image
            src={src}
            alt=""
            fill
            sizes={widthsOf(LARGE)}
            loading="eager"
            className={clsx(styles.large, come && styles.come)}
            onLoad={() => {
              setCome(true);
              onCome((before) => new Set(before).add(index));
            }}
          />
        )}
      </div>
    </li>
  );
});
