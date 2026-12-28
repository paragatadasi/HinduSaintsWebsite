"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/actions/button";
import { TextLink } from "@/components/actions/text-link";
import { Field, LongField } from "@/components/forms/field";
import { Picks } from "@/components/forms/picks";
import { Problem } from "@/components/forms/problem";
import { Tick } from "@/components/forms/tick";
import { LONGEST, problemsOf, TOPICS, wholeLink, type Written } from "@/lib/feedback/note";
import { SITE } from "@/lib/site";
import styles from "./feedback.module.css";

const FAILURES = {
  later: "Feedback could not be saved right now. Please try again shortly.",
  often: "Too many feedback notes were submitted recently. Please try again in a few minutes."
};

type Draft = Partial<Written> & { category?: string; /** The same for every try, so the note arrives once. With other words it is another note. */ key?: string };

/** What somebody has begun to write stays as long as the site is open, one draft for each page. A sheet is closed quickly. */
const drafts = new Map<string, Draft>();

type Props = {
  /** The address of the page it is about. */
  page?: string;
  /** The note has arrived. */
  onSent: (reference: string) => void;
};

/** The fields, topics and rules of the form on hindusaints.org. The note comes first, and who wrote it last. */
export function FeedbackForm({ page, onSent }: Props) {
  const whose = page ?? "";
  const [draft] = useState((): Draft => drafts.get(whose) ?? {});
  const [problems, setProblems] = useState<Partial<Written>>({});
  const [failure, setFailure] = useState<string>();
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  /** Everything that stands in the form now. */
  const written = () => {
    const values = Object.fromEntries(new FormData(form.current!)) as Record<string, string>;
    return { ...values, policy: values.policy ?? "" } as Written & Record<"category" | "company", string>;
  };

  const onInput = ({ target }: FormEvent<HTMLFormElement>) => {
    drafts.set(whose, written());
    const { name } = target as HTMLInputElement;
    if (name in problems) setProblems({ ...problems, [name]: undefined });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const source = form.current!.elements.namedItem("source") as HTMLInputElement;
    source.value = wholeLink(source.value);
    const note = written();
    const found = problemsOf(note);
    flushSync(() => {
      setProblems(found);
      setFailure(undefined);
    });
    const [first] = Object.keys(found);
    if (first) return (form.current!.elements.namedItem(first) as HTMLElement).focus();

    const key = drafts.get(whose)?.key ?? crypto.randomUUID();
    drafts.set(whose, { ...note, key });
    setSending(true);
    const answer = await send({ ...note, key, page });
    setSending(false);
    if ("failure" in answer) return setFailure(answer.failure);
    drafts.delete(whose);
    onSent(answer.reference);
  };

  const onKeyDown = ({ key, metaKey, ctrlKey }: KeyboardEvent) => {
    if (key === "Enter" && (metaKey || ctrlKey)) form.current!.requestSubmit();
  };

  return (
    // With method="dialog" nothing happens to a note that is sent before this script is there. It would stand in the address otherwise.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Cmd or Ctrl and Enter, from any field
    <form ref={form} method="dialog" className={styles.form} noValidate onInput={onInput} onSubmit={onSubmit} onKeyDown={onKeyDown}>
      <Picks question="What would you like to share?" name="category" options={[...TOPICS]} first={draft.category ?? TOPICS[0].value} />
      <LongField label="Your words" name="message" lines={4} maxLength={LONGEST.message} required placeholder={page ? "Something that moved you, a story or a source you know, a detail we should put right…" : "A question, a story, a saint you would love to meet here…"} defaultValue={draft.message} problem={problems.message} />
      <Field label="Supporting source" optional name="source" type="url" maxLength={LONGEST.source} autoComplete="off" placeholder="Link to a source" defaultValue={draft.source} problem={problems.source} />
      <div className={styles.who}>
        <Field label="Your name" optional name="name" maxLength={LONGEST.name} autoComplete="name" defaultValue={draft.name} problem={problems.name} />
        <Field label="Your email" optional name="email" type="email" maxLength={LONGEST.email} autoComplete="email" defaultValue={draft.email} problem={problems.email} />
      </div>
      {/* Only a machine finds this field. */}
      <input className="unseen" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Tick name="policy" value="accepted" required defaultChecked={Boolean(draft.policy)} problem={problems.policy}>I acknowledge the <TextLink href={SITE.privacy}>Privacy Policy</TextLink></Tick>
      {failure && <Problem role="alert">{failure}</Problem>}
      <div><Button type="submit" filled aria-disabled={sending}>{sending ? "Sharing…" : "Share with us"}</Button></div>
    </form>
  );
}

/** Hands the note over. Without a clear yes it has not arrived, and the words stay where they are. */
async function send(note: object): Promise<{ reference: string } | { failure: string }> {
  try {
    const answer = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(note), signal: AbortSignal.timeout(15_000) });
    if (answer.status === 429) return { failure: FAILURES.often };
    const { reference } = await answer.json();
    return reference ? { reference } : { failure: FAILURES.later };
  } catch {
    return { failure: FAILURES.later };
  }
}
