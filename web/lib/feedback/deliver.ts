import { randomUUID } from "node:crypto";
import { appendFile } from "node:fs/promises";
import { isPreview } from "@/lib/stage";

/** A note on its way. The names are those of the inbox in the admin of hindusaints.org, which is where notes are read. */
export type Note = {
  /** Made by the form. The same note sent twice arrives once. */
  submissionKey: string;
  category: string;
  message: string;
  supportingSourceUrl?: string;
  name?: string;
  replyTo?: string;
  pagePath?: string;
  pageTitle?: string;
  entityType?: "saint" | "place" | "tradition";
  entitySlug?: string;
};

/** Notes that were kept on this computer since it was started. */
const kept = new Map<string, string>();

/**
 * Hands a note over and returns its reference, or throws: nobody is thanked for a note that did not arrive. The live site
 * sends it to the inbox (FEEDBACK_URL, with FEEDBACK_KEY). A preview never does, because people try things there: it writes
 * the note into a file of its own.
 */
export const deliver = (note: Note) => (isPreview ? keepHere(note) : sendOn(note));

async function sendOn(note: Note) {
  const { FEEDBACK_URL, FEEDBACK_KEY } = process.env;
  if (!FEEDBACK_URL || !FEEDBACK_KEY) throw new Error("FEEDBACK_URL and FEEDBACK_KEY have to be set");
  const answer = await fetch(FEEDBACK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${FEEDBACK_KEY}` },
    body: JSON.stringify(note),
    signal: AbortSignal.timeout(8000)
  });
  if (!answer.ok) throw new Error(`The inbox answered ${answer.status}`);
  const { reference } = await answer.json();
  if (typeof reference !== "string") throw new Error("The inbox gave no reference");
  return reference;
}

async function keepHere(note: Note) {
  const before = kept.get(note.submissionKey);
  if (before) return before;
  const reference = randomUUID().slice(-8).toUpperCase();
  await appendFile(process.env.FEEDBACK_FILE ?? ".next/feedback.jsonl", `${JSON.stringify({ reference, at: new Date(), ...note })}\n`, { mode: 0o600 });
  kept.set(note.submissionKey, reference);
  return reference;
}
