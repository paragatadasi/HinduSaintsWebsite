"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Pages opened in this tab since it was loaded. */
let opened = 0;

/** Whether the way back leads to a page of this site. Older iPhones cannot say so themselves. */
export const cameFromHere = () => window.navigation?.canGoBack ?? opened > 0;

const isShown = (element: Element | null | undefined) =>
  element && element !== document.body && element.getClientRects().length > 0 && getComputedStyle(element).visibility === "visible";

/**
 * Whoever opens a page with the keyboard goes on from its beginning, and after the way back from the link they had
 * opened. For whole pages the browser does this. Next leaves it to the site: the link is gone with its page, and the
 * next Tab could lead anywhere, even to the footer.
 */
export function KeepsFocus() {
  const path = usePathname();
  const known = useRef(path);
  /** Where the focus was last on each page, and the page somebody went back to. */
  const last = useRef(new Map<string, HTMLElement>());
  const back = useRef<string>(undefined);

  useEffect(() => {
    const onFocus = ({ target }: FocusEvent) => {
      if (target instanceof HTMLElement && target.id !== "content") last.current.set(location.pathname, target);
    };
    const onBack = () => {
      back.current = location.pathname;
    };
    addEventListener("focusin", onFocus);
    addEventListener("popstate", onBack);
    return () => {
      removeEventListener("focusin", onFocus);
      removeEventListener("popstate", onBack);
    };
  }, []);

  useEffect(() => {
    if (known.current === path) return;
    known.current = path;
    opened += 1;
    const before = back.current === path ? last.current.get(path) : undefined;
    back.current = undefined;
    // A link in the header is still there, and some pages choose for themselves.
    if (isShown(document.activeElement)) return;
    (isShown(before) ? before! : document.getElementById("content")!).focus({ preventScroll: true });
  }, [path]);

  return null;
}
