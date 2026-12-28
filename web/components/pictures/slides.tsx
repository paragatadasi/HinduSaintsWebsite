"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { Action } from "@/components/actions/action";
import { SectionHead } from "@/components/type/section-head";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import answer from "./answer.module.css";
import { inSight, pageFor } from "./page-turning";
import { Picture } from "./picture";
import styles from "./slides.module.css";
import { SlidesView, SMALL } from "./slides-view";
import view from "./slides-view.module.css";
import { useOpened } from "./use-opened";

type Props = {
  title: string;
  /** The pages of one of our own posts, in their order. */
  slides: PictureRecord[];
};

/** The pages of a post in a row below an opening. A touch makes one grow until it fills the screen, and there somebody goes on from page to page. */
export function Slides({ title, slides }: Props) {
  const name = slides[0].src, count = slides.length, label = title.replaceAll("*", "");
  const row = useRef<HTMLUListElement>(null);
  const { opened, byKey, open, close } = useOpened(name);
  /** The one page of the row that the Tab key finds. From there the arrows go on. */
  const [reached, setReached] = useState(0);

  const pageAt = (index: number) => row.current!.children[index].firstElementChild as HTMLButtonElement;

  /** A page of the row, and the row moves if that page is out of sight. */
  const inRow = (index: number) => {
    const list = row.current!, { offsetLeft: left, offsetWidth: width } = list.children[index] as HTMLElement, edge = Number.parseFloat(getComputedStyle(list).paddingInlineStart);
    list.scrollTo({ left: inSight(list.scrollLeft, list.clientWidth, edge, { left, width }), behavior: "instant" });
    return pageAt(index);
  };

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
              className={clsx(styles.page, view.source, answer.forward)}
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
            close();
          }}
        />
      )}
    </section>
  );
}
