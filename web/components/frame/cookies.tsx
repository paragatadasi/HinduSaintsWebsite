"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Action } from "@/components/actions/action";
import { Button } from "@/components/actions/button";
import { IconButton } from "@/components/actions/icon-button";
import { TextLink } from "@/components/actions/text-link";
import { Problem } from "@/components/forms/problem";
import { answer, measure, useAnswer } from "@/lib/consent";
import { SITE } from "@/lib/site";
import styles from "./cookies.module.css";
import { SECTIONS } from "./sections";

/** Tells the notice that somebody wants to see it again, and which button they came from. */
const ASKED = "cookie-settings";

/** First parts of the addresses that are measured, for somebody who allows it: Home and the six ways in. Never what people search for. */
const MEASURED = ["", ...SECTIONS.flatMap(({ holds }) => holds)];

/**
 * A band of paper along the bottom, until somebody has answered. Both answers look the same, so neither is urged, and until
 * there is one it counts as no. It asks at once on every page, but never in a room where somebody sits, and on Home only when
 * the small sun has risen (app/_home/arrival.tsx).
 */
export function CookieNotice() {
  const path = usePathname();
  const allows = useAnswer();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const band = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const from = useRef<HTMLElement>(null);
  const asked = allows !== undefined;
  const answered = typeof allows === "boolean";
  const shown = open || allows === null;

  useEffect(() => {
    if (allows && MEASURED.includes(path.split("/")[1])) measure(path);
  }, [path, allows]);

  useEffect(() => {
    const onAsked = ({ detail }: CustomEventInit<HTMLElement>) => {
      from.current = detail!;
      setOpen(true);
    };
    addEventListener(ASKED, onAsked);
    return () => removeEventListener(ASKED, onAsked);
  }, []);

  useEffect(() => {
    if (open) title.current?.focus({ preventScroll: true });
  }, [open]);

  // The footer ends above it (site-footer.module.css). Measured whenever the band comes, goes or breaks its lines anew.
  useLayoutEffect(() => {
    if (!asked || !band.current) return;
    const { style } = document.documentElement;
    const watch = new ResizeObserver(([{ borderBoxSize: [{ blockSize }] }]) => style.setProperty("--notice", `${blockSize}px`));
    watch.observe(band.current);
    return () => {
      watch.disconnect();
      style.removeProperty("--notice");
    };
  }, [asked]);

  const leave = () => {
    setOpen(false);
    setFailed(false);
    from.current?.focus({ preventScroll: true });
    from.current = null;
  };
  const choose = (yes: boolean) => () => {
    const kept = answer(yes);
    if (yes && !kept) return void (setOpen(true), setFailed(true));
    leave();
  };

  if (!asked) return null;
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape, from anywhere inside of it
    <aside
      ref={band}
      className={`cookie-notice type-small ${styles.band}`}
      data-ground="paper"
      aria-labelledby="cookies"
      hidden={!shown}
      onKeyDown={({ key }: KeyboardEvent) => key === "Escape" && answered && leave()}
    >
      <h2 ref={title} id="cookies" className={`type-heading ${styles.title}`} tabIndex={-1}>Cookies and <em>privacy</em></h2>
      <div className={styles.words}>
        <p>
          We use essential storage and count visits and errors without cookies. With your permission, we also store a random ID in this browser. It is not a
          cookie, but like one it lets BhaktiHub measure repeat visits to public pages. Your page history may reveal religious interests. You can change your
          choice in Cookie settings.
        </p>
        <p><TextLink href={SITE.privacy}>Read the privacy policy</TextLink></p>
        {failed && <Problem role="alert">We couldn’t save your choice. Optional analytics are off for this visit.</Problem>}
      </div>
      <div className={styles.answers}>
        <Button onClick={choose(false)} aria-pressed={answered ? !allows : undefined}>Decline analytics</Button>
        <Button onClick={choose(true)} aria-pressed={answered ? allows : undefined}>Allow analytics</Button>
      </div>
      {answered && <IconButton icon="close" label="Close" className={styles.close} onClick={leave} />}
    </aside>
  );
}

/** In the footer: shows the notice again, with the answer somebody has given. */
export function CookieSettings() {
  const ask = ({ currentTarget }: MouseEvent) => dispatchEvent(new CustomEvent(ASKED, { detail: currentTarget }));
  return <Action tone="quiet" onClick={ask}>Cookie settings</Action>;
}
