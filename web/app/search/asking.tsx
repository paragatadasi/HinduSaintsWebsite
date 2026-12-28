"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { SearchField } from "@/components/actions/search-field";
import { largeField } from "@/components/frame/large-field";

/** Between two letters somebody types. Only a pause asks the library. */
const PAUSE = 160;

/** The question. It is answered while somebody writes, and Enter puts the keyboard of a phone away. */
export function Asking({ asked }: { /** What the answers below are about. */ asked: string }) {
  const router = useRouter();
  const [question, setQuestion] = useState(asked);
  const [searching, startSearch] = useTransition();
  const field = useRef<HTMLFormElement>(null);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The answer to a question from here must not change what somebody is still writing. A link brings a question of its own.
  const [way, setWay] = useState<{ asked: string; sent: string[] }>({ asked, sent: [] });
  if (asked !== way.asked) {
    const arrived = way.sent.indexOf(asked);
    setWay({ asked, sent: arrived < 0 ? [] : way.sent.slice(arrived + 1) });
    if (arrived < 0) setQuestion(asked);
  }

  // Ready to write in, also when the page comes back from memory. A phone would open its keyboard over the answers.
  useEffect(() => {
    const input = field.current!.querySelector("input")!;
    if (matchMedia("(hover: hover)").matches) input.focus({ preventScroll: true });
    largeField.set(input);
    return () => {
      largeField.set(undefined);
      clearTimeout(pause.current);
    };
  }, []);

  const search = (words: string) => {
    clearTimeout(pause.current);
    const asks = words.trim();
    setWay((now) => ({ ...now, sent: [...now.sent, asks] }));
    startSearch(() => router.replace((asks ? `/search?q=${encodeURIComponent(asks)}` : "/search") as Route, { scroll: false }));
  };

  return (
    <search>
      <form
        ref={field}
        action="/search"
        aria-busy={searching}
        onSubmit={(event) => {
          event.preventDefault();
          search(question);
          if (document.activeElement instanceof HTMLElement && matchMedia("(hover: none)").matches) document.activeElement.blur();
        }}
      >
        <SearchField
          large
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
