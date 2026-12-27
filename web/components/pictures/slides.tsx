"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Action } from "@/components/actions/action";
import { SectionHead } from "@/components/type/section-head";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import answer from "./answer.module.css";
import { inSight, pageFor } from "./page-turning";
import { Picture } from "./picture";
import styles from "./slides.module.css";
import { SlidesView, SMALL } from "./slides-view";
import { stepOf, takeStep } from "./step";

type Props = {
  title: string;
  /** The pages of one of our own posts, in their order. All of them are 4:5. */
  slides: PictureRecord[];
};

/** The pages of a post in a row below an opening. A touch makes one grow until it fills the screen, and there somebody goes on from page to page. */
export function Slides({ title, slides }: Props) {
  const name = slides[0].src, count = slides.length, label = title.replaceAll("*", "");
  const row = useRef<HTMLUListElement>(null);
  /** The page they were opened at, as long as they are open. */
  const [opened, setOpened] = useState<number>();
  const [byKey, setByKey] = useState(false);
  /** The one page of the row that the Tab key finds. From there the arrows go on. */
  const [reached, setReached] = useState(0);

  const pageAt = (index: number) => row.current!.children[index].firstElementChild as HTMLButtonElement;

  /** A page of the row, and the row moves if that page is out of sight. */
  const inRow = (index: number) => {
    const list = row.current!, { offsetLeft: left, offsetWidth: width } = list.children[index] as HTMLElement, edge = Number.parseFloat(getComputedStyle(list).paddingInlineStart);
    list.scrollTo({ left: inSight(list.scrollLeft, list.clientWidth, edge, { left, width }), behavior: "instant" });
    return pageAt(index);
  };

  const open = (index: number, { detail }: MouseEvent) => {
    takeStep(name, index);
    // A key makes a click, too, but one without a pointer.
    setByKey(!detail);
    setOpened(index);
  };

  // The way forward opens them again, and so does loading the page anew. On a page that was left, nothing stays open.
  useEffect(() => {
    const look = () => setOpened((now) => stepOf(name) ?? now);
    const first = requestAnimationFrame(look);
    addEventListener("popstate", look);
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("popstate", look);
      setOpened(undefined);
    };
  }, [name]);

  return (
    <section className={styles.slides} aria-label={label}>
      <SectionHead title={title}>
        <Action arrow="right" tone="quiet" aria-label={`Open all ${count} pages`} onClick={(event) => open(0, event)}>{count} pages</Action>
      </SectionHead>
      <ul ref={row} className={styles.row}>
        {slides.map((slide, index) => (
          <li key={slide.src}>
            <button
              type="button"
              className={clsx(styles.page, answer.forward)}
              tabIndex={index === reached ? undefined : -1}
              onFocus={() => setReached(index)}
              onClick={(event) => open(index, event)}
              onKeyDown={(event) => {
                const to = pageFor(event.key, index, count);
                if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
                event.preventDefault();
                pageAt(to).focus();
              }}
            >
              <span className="unseen">Page {index + 1}. </span>
              <Picture of={slide} sizes={SMALL} fill />
            </button>
          </li>
        ))}
      </ul>
      {opened !== undefined && (
        <SlidesView
          name={name}
          label={label}
          slides={slides}
          start={opened}
          byKey={byKey}
          inRow={inRow}
          onClosed={(at) => {
            setReached(at);
            setOpened(undefined);
          }}
        />
      )}
    </section>
  );
}
