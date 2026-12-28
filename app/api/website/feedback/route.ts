import { NextResponse } from "next/server";
import { z } from "zod";
import { bringsKey } from "@/lib/bearer-key";
import { resolveFeedbackContext } from "@/lib/feedback-context";
import { createSlidingWindowRateLimiter } from "@/lib/feedback-rate-limit";
import { feedbackNoteSchema, findFeedbackReference, saveFeedback } from "@/lib/feedback-submission";

export const runtime = "nodejs";

/** More than the longest note needs, in any script. */
const MAX_PAYLOAD_BYTES = 64_000;

/** Also names the page, because many pages of the new website are unknown to this database. */
const websiteNoteSchema = feedbackNoteSchema.extend({
  pageTitle: z.string().trim().max(500).optional()
}).strict();

/**
 * All notes come from one server, so the limit of the form on this site, five from one address, would shut everybody
 * out after the fifth. The website applies it to its visitors itself (web/lib/feedback/limit.ts). This is a ceiling
 * for all of them together: neither a flood there nor a stolen key can fill the inbox.
 */
const ceiling = createSlidingWindowRateLimiter({ limit: 100 });

/**
 * Takes the notes of the feedback form on the new website into the inbox (/admin/feedback) and answers with their
 * reference. The website sends FEEDBACK_INBOX_KEY (web/lib/feedback/deliver.ts). It has asked for the acknowledgement
 * of the Privacy Policy before. Everybody else gets the same answer as for an address that does not exist.
 */
export async function POST(request: Request) {
  if (!bringsKey(request.headers.get("authorization"), process.env.FEEDBACK_INBOX_KEY)) return new NextResponse(null, { status: 404 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return refuse(415, "Send the note as JSON.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PAYLOAD_BYTES) return refuse(413, "The note is too large.");
  const body = await request.text();
  if (body.length > MAX_PAYLOAD_BYTES) return refuse(413, "The note is too large.");

  const parsed = websiteNoteSchema.safeParse(parseJson(body));
  if (!parsed.success) {
    // Which fields it was, and never what somebody wrote.
    console.warn("A note from the new website was refused:", parsed.error.issues.map(({ code, path }) => path.join(".") || code).join(", "));
    return refuse(400, "The note is not valid.");
  }

  const feedback = parsed.data;
  try {
    const existingReference = await findFeedbackReference(feedback.submissionKey);
    if (existingReference) return accept(existingReference);
    if (!ceiling.consume("website")) return refuse(429, "Too many notes were handed in recently.");

    const context = await resolveFeedbackContext(feedback);
    return accept(await saveFeedback(feedback, context && { ...context, pageTitle: context.pageTitle ?? feedback.pageTitle }));
  } catch (error) {
    console.error("A note from the new website could not be saved:", kindOf(error));
    return refuse(503, "The note could not be saved.");
  }
}

function accept(reference: string) {
  return NextResponse.json({ reference }, { headers: { "Cache-Control": "no-store" } });
}

function refuse(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function parseJson(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

/** The database repeats in its message what it was asked to write, so only the name and the code of an error are kept. */
function kindOf(error: unknown) {
  if (!(error instanceof Error)) return "unknown";
  return "code" in error ? `${error.name} ${error.code}` : error.name;
}
