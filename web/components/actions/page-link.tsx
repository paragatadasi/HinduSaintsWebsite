"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { savesData } from "@/lib/design/saves-data";
import { slugOf } from "@/lib/params";

type Props = Omit<ComponentProps<typeof Link>, "href" | "prefetch" | "transitionTypes"> & {
  href: string;
  /** For the links around every page. Whatever they lead to is not fetched before somebody reaches for it. */
  later?: boolean;
};

/** Leads to somebody else every time (app/encounter/). Next would remember whom it was the first time. */
const SURPRISE = "/encounter";

/**
 * A link to a page of this site. The page is fetched when somebody reaches for the link, so it is there when they
 * open it, and a cover can grow into it (components/pictures/morph.tsx). Everything that opens a record uses it.
 *
 * A mouse reaches for a link by moving on it. What only passes below it while the page scrolls is not meant, and neither is
 * what a finger lies on: most fingers want to scroll, and just then the page should have nothing else to do.
 *
 * What a page needs at least comes as soon as a link is in sight, except where every megabyte counts.
 */
export function PageLink({ href, later, ...props }: Props) {
  const [reached, setReached] = useState(false);
  // These two are left to the browser.
  if (href.startsWith("#") || href === SURPRISE) {
    const { children, onClick, replace: _, scroll: __, ...link } = props;
    return <a {...link} href={href} onClick={(event) => { if (href !== SURPRISE) tellNext(); onClick?.(event); }}>{children}</a>;
  }
  const reach = () => setReached(true);
  const whose = slugOf(href);
  return (
    <Link
      {...props}
      href={href as Route}
      prefetch={reached || (later || savesData() ? false : "auto")}
      transitionTypes={whose ? [whose] : undefined}
      onPointerMove={({ pointerType, movementX, movementY }) => {
        if (!reached && pointerType !== "touch" && (movementX || movementY)) reach();
      }}
      onFocus={reach}
    />
  );
}

/**
 * The browser goes to a place on the same page by itself. Next would go there without telling anybody, and whatever
 * follows the address, such as a deck, listens for "hashchange". Next learns of the step afterwards: it would not know
 * the way back to it, and leave the wrong page on the screen.
 */
function tellNext() {
  addEventListener("hashchange", () => history.replaceState(null, "", location.href), { once: true });
}
