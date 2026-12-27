"use client";

import clsx from "clsx";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { PageLink } from "@/components/actions/page-link";
import { SearchField } from "@/components/actions/search-field";
import { Tip } from "@/components/actions/tip";
import { Icon } from "@/components/icon";
import { markPage } from "@/lib/design/mark-page";
import { largeField } from "./large-field";
import styles from "./search-bar.module.css";

/** How many names it shows. Whoever wants another one writes another letter, or goes to the page with all of them. */
const MOST = 7;
/** No line of the list is chosen, and Enter leads to the page with everything. */
const NONE = -1;
/** A mouse that rests on the sign means it. One that passes over it means nothing. */
const REST = 90;

/** How to find a name, and how to show those that were found. Nothing else in the header needs it, so it comes when somebody reaches for the sign. */
type Shelf = Awaited<ReturnType<typeof bring>>;
const bring = async () => {
  const { openShelf, Rows } = await import("./search-rows");
  return { find: await openShelf(), Rows };
};

/**
 * The sign in the header. It opens where it stands into a line to write on, and the names that fit appear below while somebody
 * writes. Enter leads to the search page, which looks into the texts, too. Without a script the sign leads there as well.
 */
export function SearchBar({ className }: { className: string }) {
  const id = useId();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [at, setAt] = useState(NONE);
  const [shelf, setShelf] = useState<Shelf | "asked" | "failed">();
  const bar = useRef<HTMLElement>(null);
  const sign = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);

  const words = question.trim();
  const known = typeof shelf === "object" ? shelf : undefined;
  const found = useMemo(() => (words ? known?.find(words) : undefined), [known, words]);
  const shown = found?.slice(0, MOST) ?? [];
  const all = (words ? `/search?q=${encodeURIComponent(words)}` : "/search") as Route;
  const answers = open && words.length > 0;
  const idOf = (index: number) => `${id}-${index}`;

  // Another page has come, and nobody has asked anything there yet.
  const [on, setOn] = useState(path);
  if (on !== path) {
    setOn(path);
    setOpen(false);
    setQuestion("");
    setAt(NONE);
  }
  // Before the new page asks whether somebody is still busy up here (keeps-focus.tsx).
  useLayoutEffect(() => {
    fieldIn(bar.current)?.blur();
  }, [path]);

  const reach = () => {
    clearTimeout(rest.current);
    if (shelf && shelf !== "failed") return;
    setShelf("asked");
    // Without the names Enter still works, and the next letter asks for them again.
    bring().then(setShelf, () => setShelf("failed"));
  };
  const close = () => {
    setOpen(false);
    setAt(NONE);
    fieldIn(bar.current)?.blur();
  };
  const begin = () => {
    // The search page has a field of its own, and nobody needs two.
    const large = path === "/search" ? largeField.get() : undefined;
    const field = large ?? fieldIn(bar.current);
    if (!large) {
      reach();
      // The line has to be there within this touch, or an iPhone keeps its keyboard to itself.
      flushSync(() => setOpen(true));
    }
    field?.focus({ preventScroll: !large });
    field?.select();
  };
  /** What somebody has chosen stays marked until its page is there. The keyboard of a phone goes at once. */
  const leave = (index: number, href: string) => {
    setAt(index);
    fieldIn(bar.current)?.blur();
    if (href.split("?")[0] === path) close();
  };

  useEffect(() => {
    if (!open) return;
    const unmark = markPage("data-searching"), off = new AbortController(), { signal } = off;
    document.addEventListener("pointerdown", ({ target }) => void (bar.current!.contains(target as Node) || close()), { capture: true, signal });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      close();
      sign.current!.focus({ preventScroll: true });
    }, { signal });
    return () => {
      unmark();
      off.abort();
    };
  }, [open]);

  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const uncover = markPage("data-covered"), view = window.visualViewport, off = new AbortController(), { signal } = off;
    // The keyboard of a phone lies over the page, and only the visual viewport knows how much of it is left.
    const look = () => view && box.style.setProperty("--seen", `${view.offsetTop + view.height}px`);
    look();
    view?.addEventListener("resize", look, { signal });
    view?.addEventListener("scroll", look, { signal });
    // The field keeps the keyboard while a mouse chooses.
    box.addEventListener("mousedown", (event) => event.preventDefault(), { signal });
    // Where the list has nothing to scroll, the page behind it would.
    const hold = (event: WheelEvent | TouchEvent) => {
      const zooms = event.ctrlKey || ("touches" in event && event.touches.length > 1), names = rows.current;
      if (!zooms && event.cancelable && !(names?.contains(event.target as Node) && names.scrollHeight > names.clientHeight)) event.preventDefault();
    };
    box.addEventListener("wheel", hold, { passive: false, signal });
    box.addEventListener("touchmove", hold, { passive: false, signal });
    return () => {
      uncover();
      off.abort();
    };
  }, [answers]);

  const onKeyDown = (event: KeyboardEvent) => {
    // Somebody is still putting a letter together, as one does in Devanagari.
    if (event.nativeEvent.isComposing) return;
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (by && answers) {
      event.preventDefault();
      const next = step(at, by, shown.length + 1);
      setAt(next);
      bringInSight(rows.current, document.getElementById(idOf(next)));
    } else if (event.key === "Enter" && at > NONE) {
      event.preventDefault();
      document.getElementById(idOf(at))?.click();
    } else if (event.key === "Tab") {
      // Safari passes over the cross, and does not say where it goes.
      setTimeout(() => bar.current?.contains(document.activeElement) || close());
    } else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) setAt(NONE);
  };

  // A <datalist> has no room for faces, and nothing in it can be opened in a new tab.
  /* oxlint-disable jsx-a11y/prefer-tag-over-role */
  return (
    <search ref={bar} className={styles.search} data-searching={open || undefined} onBlur={({ relatedTarget, currentTarget }) => relatedTarget && !currentTarget.contains(relatedTarget) && close()}>
      <form
        action="/search"
        onSubmit={(event) => {
          event.preventDefault();
          router.push(all);
          leave(shown.length, all);
        }}
      >
        <div className={styles.line}>
          <SearchField
            name="q"
            label="Saints, places, stories"
            value={question}
            enterKeyHint="search"
            autoCapitalize="none"
            autoCorrect="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={answers}
            aria-controls={`${id}-found`}
            aria-activedescendant={answers && at > NONE ? idOf(at) : undefined}
            onChange={(event) => {
              setQuestion(event.target.value);
              setAt(NONE);
              reach();
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <button
          ref={sign}
          type={open ? "button" : "submit"}
          className={clsx(className, styles.sign)}
          aria-label={open ? "Close the search" : "Search"}
          onPointerEnter={({ pointerType }) => { if (pointerType !== "touch") rest.current = setTimeout(reach, REST); }}
          onPointerLeave={() => clearTimeout(rest.current)}
          onClick={(event) => {
            event.preventDefault();
            // Whoever clicks twice, out of habit, means once.
            if (event.detail > 1) return;
            if (open) close();
            else begin();
          }}
        >
          <Icon name="search" />
          <Icon name="close" />
          {!open && <Tip end>Search</Tip>}
        </button>
        {answers && (
          <div ref={list} className={styles.answers}>
            {shelf === "asked" && <p className={`type-small quiet ${styles.note} ${styles.moment}`}>One moment</p>}
            {found?.length === 0 && <p className={styles.note}><span className="type-action">Nothing <em>by that name</em></span><br /><span className="type-small quiet">A shorter part of it often finds more.</span></p>}
            <div id={`${id}-found`} role="listbox" aria-label="Found by name" className={styles.found}>
              {known && shown.length > 0 && <div ref={rows} role="presentation" className={styles.rows}><known.Rows found={shown} at={at} idOf={idOf} onOpen={leave} /></div>}
              <PageLink later id={idOf(shown.length)} href={all} role="option" tabIndex={-1} aria-selected={at === shown.length} className={`type-action ${styles.all}`} onClick={() => leave(shown.length, all)}>
                <span>{found?.length === 0 ? "Look in all texts for" : "All results for"} “{words}”</span>
                <Icon name="arrow-right" />
              </PageLink>
            </div>
          </div>
        )}
      </form>
      <p className="unseen" aria-live="polite">{answers && found ? `${found.length || "Nothing"} found by name` : ""}</p>
    </search>
  );
}

const fieldIn = (bar: HTMLElement | null) => bar?.querySelector("input");

/** With the arrow keys: down the list, on to none of its lines, and to the first again. */
const step = (at: number, by: number, lines: number) => ((at + 1 + by + lines + 1) % (lines + 1)) - 1;

/** Only the list scrolls. `scrollIntoView` would take the page along, as far as its header needs room. */
function bringInSight(rows: HTMLElement | null, line: HTMLElement | null) {
  if (!line || !rows?.contains(line)) return;
  rows.scrollTop = Math.min(line.offsetTop, Math.max(line.offsetTop + line.offsetHeight - rows.clientHeight, rows.scrollTop));
}
