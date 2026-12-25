"use client";

import type { Route } from "next";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { SearchField } from "@/components/actions/search-field";
import styles from "./search.module.css";

/** Between two letters somebody types. Only a pause asks the library. */
const PAUSE = 160;

/** The question. It answers while somebody writes, and Enter puts the keyboard of a phone away. */
export function Asking() {
  const router = useRouter();
  const asked = useSearchParams().get("q") ?? "";
  const [question, setQuestion] = useState(asked);
  const [searching, startSearch] = useTransition();
  const field = useRef<HTMLFormElement>(null);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A link can bring another question here while this page still remembers the last one.
  const [known, setKnown] = useState({ asked, sent: asked });
  if (asked !== known.asked) {
    setKnown({ ...known, asked });
    if (asked !== known.sent) setQuestion(asked);
  }

  // Ready to write in, also when the page comes back from memory. A phone would open its keyboard over the answers.
  useEffect(() => {
    if (matchMedia("(hover: hover)").matches) field.current?.querySelector("input")?.focus({ preventScroll: true });
    return () => clearTimeout(pause.current);
  }, []);

  const search = (words: string) => {
    clearTimeout(pause.current);
    setKnown((now) => ({ ...now, sent: words.trim() }));
    startSearch(() => router.replace((words.trim() ? `/search?q=${encodeURIComponent(words.trim())}` : "/search") as Route, { scroll: false }));
  };

  return (
    <search>
      <form
        ref={field}
        action="/search"
        className={styles.asking}
        aria-busy={searching}
        onSubmit={(event) => {
          event.preventDefault();
          search(question);
          if (document.activeElement instanceof HTMLElement && matchMedia("(hover: none)").matches) document.activeElement.blur();
        }}
      >
        <SearchField
          name="q"
          label="Saints, places, traditions, stories"
          value={question}
          enterKeyHint="search"
          onChange={({ target: { value } }) => {
            setQuestion(value);
            clearTimeout(pause.current);
            pause.current = setTimeout(() => search(value), PAUSE);
          }}
        />
      </form>
    </search>
  );
}
