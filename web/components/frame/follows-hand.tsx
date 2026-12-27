"use client";

import { useEffect } from "react";

/** What the style sheets ask, and two conditions that are always and never met. They fit wherever the question stands. */
const QUESTION = "(hover: hover)";
const YES = "(min-width: 0)";
const NO = "(max-width: 0)";

/**
 * Hover follows the hand, not what a computer says about itself. Some laptops with a touchscreen say that they have no mouse,
 * and then nothing on the site would answer to one. So every style sheet asks as usual, @media (hover: hover), and as soon as
 * a hand shows that the answer was wrong it is given here: a mouse, a trackpad or a pen switches hover on, a finger switches
 * it off. Where the computer is right, as on every phone, nothing is touched. A rule that is written again, even with the same
 * words, makes the browser lay out the whole page, so every sheet is read once and every rule is written only if it changes.
 */
export function FollowsHand() {
  useEffect(() => {
    const computer = matchMedia(QUESTION);
    const asked = new Map<CSSMediaRule, { question: string; now: string }>();
    const read = new WeakSet<CSSStyleSheet>();
    let hovers = computer.matches;

    const lookThrough = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && rule.media.mediaText.includes(QUESTION)) asked.set(rule, { question: rule.media.mediaText, now: rule.media.mediaText });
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
      const given = hovers === computer.matches ? QUESTION : hovers ? YES : NO;
      for (const [rule, { question, now }] of asked) {
        const text = question.replace(QUESTION, given);
        if (text === now) continue;
        rule.media.mediaText = text;
        asked.set(rule, { question, now: text });
      }
    };

    const onHand = ({ pointerType }: PointerEvent) => {
      if ((pointerType !== "touch") === hovers) return;
      hovers = !hovers;
      answer();
    };
    // The next page brings style sheets of its own. The window never hears of what has loaded, only the document does.
    const onLoad = ({ target }: Event) => {
      if (target instanceof HTMLLinkElement && target.sheet && hovers !== computer.matches) answer();
    };
    const kinds = ["pointerover", "pointermove", "pointerdown"] as const;
    for (const kind of kinds) addEventListener(kind, onHand, { capture: true, passive: true });
    document.addEventListener("load", onLoad, true);
    return () => {
      for (const kind of kinds) removeEventListener(kind, onHand, true);
      document.removeEventListener("load", onLoad, true);
    };
  }, []);
  return null;
}
