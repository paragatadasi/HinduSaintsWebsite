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
 * it off. Where the computer is right, as on every phone, nothing is touched.
 */
export function FollowsHand() {
  useEffect(() => {
    const computer = matchMedia(QUESTION);
    const asked = new Map<CSSMediaRule, string>();
    let hovers = computer.matches;

    const lookThrough = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && !asked.has(rule) && rule.media.mediaText.includes(QUESTION)) asked.set(rule, rule.media.mediaText);
        if ("cssRules" in rule) lookThrough(rule.cssRules as CSSRuleList);
      }
    };
    const answer = () => {
      for (const sheet of document.styleSheets) {
        try {
          lookThrough(sheet.cssRules);
        } catch {
          // Some browser extension's own. Nobody may read it.
        }
      }
      const given = hovers === computer.matches ? QUESTION : hovers ? YES : NO;
      for (const [rule, question] of asked) rule.media.mediaText = question.replace(QUESTION, given);
    };

    const onHand = ({ pointerType }: PointerEvent) => {
      if ((pointerType !== "touch") === hovers) return;
      hovers = !hovers;
      answer();
    };
    // The next page brings style sheets of its own. The window never hears of what has loaded, only the document does.
    const onLoad = ({ target }: Event) => {
      if (target instanceof HTMLLinkElement && hovers !== computer.matches) answer();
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
