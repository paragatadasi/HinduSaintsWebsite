"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "@/components/actions/icon-button";
import { Lean } from "@/components/type/lean";
import styles from "./leaf.module.css";

type Props = {
  title: string;
  open: boolean;
  /** Somebody puts it away: with the cross, the Escape key, or a touch beside it. */
  onClose: () => void;
  children: ReactNode;
};

/**
 * A leaf of paper that lies over the page until somebody puts it away: a list of names to choose from, how to read
 * something. What belongs to the page itself stands on the page, and what few people need, in a <Disclosure>.
 */
export function Leaf({ title, open, onClose, children }: Props) {
  const heading = useId();
  const leaf = useRef<HTMLDialogElement>(null);

  // A page that was left stays in memory. Nothing lies on it any more when somebody comes back.
  useEffect(() => {
    if (!open) return;
    const dialog = leaf.current!;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- a touch beside the leaf; the keyboard has the cross and Escape
    <dialog ref={leaf} className={styles.leaf} data-ground="paper" aria-labelledby={heading} onClose={onClose} onClick={({ target, currentTarget }) => target === currentTarget && onClose()}>
      {open && (
        <div className={styles.page}>
          <div className={styles.head}>
            <h2 id={heading} className="type-heading"><Lean>{title}</Lean></h2>
            <IconButton icon="close" label="Close" onClick={onClose} />
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
