"use client";

import { useEffect } from "react";
import { whenStill } from "@/components/movement/still";

/** What the style sheets ask, and a condition that is always met. It fits wherever the question stands. */
const QUESTION = "(hover: hover)";
const YES = "(min-width: 0)";

/**
 * Some laptops with a touchscreen say that they have no mouse, and then no link on the site would answer to one. So every style
 * sheet asks as usual, @media (hover: hover), and once a mouse has moved it is told yes for as long as the site is open. Where the
 * computer is right, as on every phone, nothing is touched. A rule that is written again makes the browser lay out the whole
 * page. So this happens once, when the page rests, and a finger never takes it back.
 */
export function FollowsHand() {
  useEffect(() => {
    if (matchMedia(QUESTION).matches) return;
    const off = new AbortController(), { signal } = off, read = new WeakSet<CSSStyleSheet>();
    let hovers = false;

    const lookThrough = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && rule.media.mediaText.includes(QUESTION)) rule.media.mediaText = rule.media.mediaText.replace(QUESTION, YES);
        if ("cssRules" in rule) lookThrough(rule.cssRules as CSSRuleList);
      }
    };
    const answer = () => {
      for (const sheet of document.styleSheets) {
        if (read.has(sheet)) continue;
        read.add(sheet);
        try {
          lookThrough(sheet.cssRules);
        } catch {
          // Some browser extension's own. Nobody may read it.
        }
      }
    };

    const onMove = async ({ pointerType }: PointerEvent) => {
      if (hovers || pointerType === "touch") return;
      hovers = true;
      removeEventListener("pointermove", onMove, true);
      await whenStill(signal);
      if (!signal.aborted) answer();
    };
    addEventListener("pointermove", onMove, { capture: true, passive: true, signal });
    // The next page brings style sheets of its own. The window never hears of what has loaded, only the document does.
    document.addEventListener("load", ({ target }) => {
      if (hovers && target instanceof HTMLLinkElement && target.sheet) answer();
    }, { capture: true, signal });
    return () => off.abort();
  }, []);
  return null;
}
