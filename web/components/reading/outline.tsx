"use client";

import { useEffect, useState } from "react";
import type { Chapter } from "@/lib/design/anchors";
import { Disclosure } from "./disclosure";
import styles from "./outline.module.css";

/** The chapters of a long text: beside it on a laptop, folded together above it on a phone. */
export function Outline({ chapters, title = "On this page" }: { chapters: Chapter[]; title?: string }) {
  const reading = useChapterInView(chapters);
  if (chapters.length < 2) return null;
  const list = (
    <ol className={`type-action ${styles.chapters}`}>
      {chapters.map((chapter) => <li key={chapter.id}><a href={`#${chapter.id}`} aria-current={chapter.id === reading ? "location" : undefined}>{chapter.title}</a></li>)}
    </ol>
  );
  return (
    <nav aria-label={title}>
      <div className={styles.folded}><Disclosure title={title}>{list}</Disclosure></div>
      <div className={styles.beside}><p className="type-caps accent">{title}</p>{list}</div>
    </nav>
  );
}

/** The last chapter that has passed the upper third of the screen. */
function useChapterInView(chapters: Chapter[]) {
  const [current, setCurrent] = useState<string>();
  useEffect(() => {
    const headings = chapters.map(({ id }) => document.getElementById(id)).filter((heading) => heading !== null);
    const look = () => setCurrent(headings.findLast((heading) => heading.getBoundingClientRect().top < innerHeight / 3)?.id);
    const observer = new IntersectionObserver(look, { rootMargin: "0px 0px -66% 0px" });
    for (const heading of headings) observer.observe(heading);
    return () => observer.disconnect();
  }, [chapters]);
  return current;
}
