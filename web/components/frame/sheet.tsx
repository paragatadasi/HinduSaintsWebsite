"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { IconButton } from "@/components/actions/icon-button";
import { markPage } from "@/lib/design/mark-page";
import styles from "./sheet.module.css";

type Props = {
  /** What it is for. Read aloud when it comes. */
  label: string;
  open: boolean;
  /** Somebody puts it away: with the cross, the Escape key, or a touch beside it. */
  onClose: () => void;
  /** With a title in an <h2>. A button that puts the sheet away, too, has `onClick={leaveSheet}`. */
  children: ReactNode;
};

/** The same as the Escape key. */
export const leaveSheet = ({ currentTarget }: MouseEvent) => currentTarget.closest("dialog")?.dispatchEvent(new Event("cancel", { cancelable: true }));

/**
 * A sheet beside the page, which stays in sight and can still be scrolled. On a phone it has the whole screen. For something
 * that takes a while and speaks of that page. A list, or how to read something, is a <Leaf>.
 */
export function Sheet({ label, open, onClose, children }: Props) {
  const sheet = useRef<HTMLDialogElement>(null);
  /** Whether a press began beside it. Somebody who marks words may let go there, and doesn't want to leave. */
  const beside = useRef(false);

  useEffect(() => {
    if (!open) return;
    const dialog = sheet.current!, uncover = markPage("data-covered");
    dialog.removeAttribute("data-leaving");
    dialog.showModal();
    dialog.querySelector("h2")?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      uncover();
    };
  }, [open]);

  /** It goes the way it came, and is closed when it is out of sight. */
  const leave = async () => {
    const dialog = sheet.current!;
    dialog.setAttribute("data-leaving", "");
    await Promise.allSettled(dialog.getAnimations().map(({ finished }) => finished));
    onClose();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- a touch beside the sheet; the keyboard has the cross and Escape
    <dialog
      ref={sheet}
      className={styles.sheet}
      data-ground="paper"
      aria-label={label}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        void leave();
      }}
      onPointerDown={({ target, currentTarget }) => {
        beside.current = target === currentTarget;
      }}
      onClick={({ target, currentTarget }) => beside.current && target === currentTarget && void leave()}
    >
      {open && (
        <div className={styles.page}>
          {children}
          <IconButton icon="close" label="Close" className={styles.close} onClick={leaveSheet} />
        </div>
      )}
    </dialog>
  );
}
