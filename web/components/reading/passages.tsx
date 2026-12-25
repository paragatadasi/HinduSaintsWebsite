"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { IconButton } from "@/components/actions/icon-button";
import { Icon } from "@/components/icon";
import { choices } from "@/lib/design/choices";
import { vars } from "@/lib/design/vars";
import { isKept, keep, letGo, useJourney, type Kept } from "@/lib/journey";
import styles from "./passages.module.css";

/** What can be saved with one touch: a paragraph, or a quotation with the line that says whose it is. Anything else is a selection. */
const PASSAGE = "blockquote, :is(p, li):not(blockquote *)";

/** Milliseconds the answer to a touch stays, with its way back. */
const ANSWER = 5200;

/** `done` says what the last touch did, and offers to undo it. */
type Offer = { words: string; range: Range; left: number; top: number; done?: "Saved to My Journey" | "Removed from My Journey" };

type Props = { page: Omit<Kept, "words">; children: ReactNode };

/**
 * Lets people save words from a text. A touch on a paragraph or a quotation offers the whole of it, a selection offers exactly that.
 * Nothing stands in the text for this: a paragraph answers when a pointer or the keyboard reaches it. Saved words keep a
 * soft colour, and My Journey leads back to them. Without My Journey it is the text and nothing else.
 */
export function Passages(props: Props) {
  return choices.journey ? <Saveable {...props} /> : <div>{props.children}</div>;
}

function Saveable({ page, children }: Props) {
  const text = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  /** The paragraph the keyboard chose. It goes on from there once the offer has gone. */
  const chosen = useRef<HTMLElement>(undefined);
  const journey = useJourney();
  const [offer, setOffer] = useState<Offer>();

  const offerRange = (range: Range) => {
    const words = wordsOf(range);
    const area = text.current!.getBoundingClientRect();
    const end = Array.from(range.getClientRects()).at(-1);
    if (words.length < 3 || !end) return setOffer(undefined);
    setOffer({ words, range, left: (end.left + end.right) / 2 - area.left, top: end.bottom - area.top });
  };
  const offerPassage = (passage: Element) => {
    const range = document.createRange();
    range.selectNodeContents(passage);
    offerRange(range);
  };
  const close = () => {
    if (tools.current?.contains(document.activeElement)) chosen.current?.focus({ preventScroll: true });
    setOffer(undefined);
  };

  // A selection can come from a mouse, a finger or the keyboard. All three end here.
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout>;
    const onSelection = () => {
      clearTimeout(wait);
      wait = setTimeout(() => {
        const selection = document.getSelection();
        const range = selection?.rangeCount ? selection.getRangeAt(0) : undefined;
        if (range && !range.collapsed && text.current?.contains(range.commonAncestorContainer)) offerRange(range.cloneRange());
      }, 220);
    };
    document.addEventListener("selectionchange", onSelection);
    return () => {
      clearTimeout(wait);
      document.removeEventListener("selectionchange", onSelection);
    };
  }, []);

  const onClick = ({ target }: MouseEvent) => {
    if (!(target instanceof Element) || target.closest("a, button, summary") || !document.getSelection()?.isCollapsed) return;
    const passage = target.closest(PASSAGE);
    if (!passage || (offer && !offer.done)) return setOffer(undefined);
    offerPassage(passage);
  };

  // The keyboard goes from one paragraph to the next. They are not on the way of the Tab key: a long life has dozens.
  const choose = (passage: HTMLElement | undefined) => {
    if (!passage) return;
    chosen.current = passage;
    passage.tabIndex = -1;
    passage.focus();
  };
  const passagesNow = () => Array.from(text.current!.querySelectorAll<HTMLElement>(PASSAGE)).filter((one) => !one.querySelector(PASSAGE) && one.getClientRects().length > 0);
  const onKeyDown = (event: KeyboardEvent) => {
    const passages = passagesNow();
    const here = passages.indexOf(event.target as HTMLElement);
    if (here < 0 || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
    event.preventDefault();
    if (event.key !== "Enter") return choose(passages[here + (event.key === "ArrowDown" ? 1 : -1)]);
    flushSync(() => offerPassage(passages[here]));
    tools.current?.querySelector("button")!.focus();
  };

  const offered = Boolean(offer);
  useEffect(() => {
    if (!offered) return;
    const onEscape = ({ key }: globalThis.KeyboardEvent) => key === "Escape" && close();
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [offered]);

  const kept = journey.kept.filter((item) => item.words && item.href.startsWith(`${page.href}#`));
  useHighlight(styles.kept, () => kept.flatMap(({ words }) => rangeOf(text.current, words!) ?? []), JSON.stringify(kept));
  useHighlight(styles.offered, () => (offer ? [offer.range] : []), offer?.words);

  // My Journey leads back to the words themselves.
  useEffect(() => {
    const item = journey.kept.find(({ href, words }) => words && href === `${page.href}${location.hash}`);
    const range = item && rangeOf(text.current, item.words!);
    if (!range) return;
    // They may lie in a part that is folded.
    range.startContainer.parentElement?.closest("details")?.setAttribute("open", "");
    scrollTo({ top: range.getBoundingClientRect().top + scrollY - innerHeight / 3 });
    // Only on arrival. Saving something else must not move the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.href]);

  useEffect(() => {
    if (!offer?.done) return;
    const leave = setTimeout(close, ANSWER);
    return () => clearTimeout(leave);
  }, [offer]);

  const item = offer && { ...page, href: `${page.href}#words-${numberOf(offer.words)}`, words: offer.words };
  const already = item && isKept(journey, item);
  const save = () => {
    if (already) letGo(item!);
    else keep(item!);
    document.getSelection()?.removeAllRanges();
    // Undoing needs no answer of its own: the colour of the words says it.
    setOffer(offer!.done ? undefined : { ...offer!, done: already ? "Removed from My Journey" : "Saved to My Journey" });
  };

  return (
    <div className={styles.passages}>
      <button type="button" className={`type-action ${styles.enter}`} onClick={() => choose(passagesNow()[0])}>Save words with the arrow keys and Enter</button>
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the button above leads the keyboard into the text */}
      <div ref={text} className={styles.text} onClick={onClick} onKeyDown={onKeyDown}>{children}</div>
      {offer && (
        <div ref={tools} className={styles.offer} style={vars({ "--left": `${offer.left}px`, "--top": `${offer.top}px` })}>
          {offer.done && <p className={`type-action ${styles.done}`}>{offer.done}</p>}
          <button type="button" className={`type-action ${styles.save}`} onClick={save}>
            {offer.done ? "Undo" : <><Icon name={already ? "bookmark-filled" : "bookmark"} />{already ? "Remove from My Journey" : "Save these words"}</>}
          </button>
          <IconButton icon="close" label="Close" onClick={close} />
        </div>
      )}
      <output className="unseen">{offer?.done}</output>
    </div>
  );
}

/**
 * Colours words without touching the text (CSS Custom Highlight API). Where it is missing, saving still works.
 * The name comes from the stylesheet, because CSS modules rename highlights like classes.
 */
function useHighlight(name: string, ranges: () => Range[], when: string | undefined) {
  useEffect(() => {
    if (typeof Highlight === "undefined") return;
    CSS.highlights.set(name, new Highlight(...ranges()));
    return () => void CSS.highlights.delete(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, when]);
}

/** The words of a passage without the breaks of its lines. Only the source of a quotation, "— Tukaram", keeps its own. */
const wordsOf = (range: Range) => range.toString().split(/\n\s*(?=— )/).map((part) => part.replace(/\s+/g, " ").trim()).join("\n").trim();

/** Finds words in a text again, wherever its paragraphs and links divide them. */
function rangeOf(root: Node | null, words: string) {
  if (!root) return undefined;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const letters: Array<{ node: Node; offset: number }> = [];
  const wanted = words.replace(/\s+/g, "");
  let text = "";
  while (walker.nextNode()) {
    const value = walker.currentNode.nodeValue!;
    for (let offset = 0; offset < value.length; offset += 1) {
      if (/\s/.test(value[offset])) continue;
      text += value[offset];
      letters.push({ node: walker.currentNode, offset });
    }
  }
  const start = text.indexOf(wanted);
  if (start < 0) return undefined;
  const range = document.createRange();
  range.setStart(letters[start].node, letters[start].offset);
  range.setEnd(letters[start + wanted.length - 1].node, letters[start + wanted.length - 1].offset + 1);
  return range;
}

/** A short number for some words, always the same one, for the address that leads back to them. */
const numberOf = (words: string) => [...words].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) >>> 0, 7).toString(36);
