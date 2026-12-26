import { z } from "zod";
import { db } from "@/lib/db";
import type { FeedbackContext } from "@/lib/feedback-context";

/** What a feedback note has to be, from the form of this site and from the new website alike. */
export const feedbackNoteSchema = z.object({
  submissionKey: z.string().uuid(),
  category: z.enum([
    "comment_testimony",
    "correction",
    "source_citation",
    "name_spelling",
    "missing_information",
    "technical_issue",
    "other"
  ]),
  name: z.string().trim().max(120).optional(),
  replyTo: z.string().trim().email().max(254).optional(),
  message: z.string().trim().min(1, "Share a note before sending.").max(5000),
  supportingSourceUrl: z.string().trim().url().max(1000).optional().refine(
    (value) => !value || value.startsWith("https://") || value.startsWith("http://"),
    "Supporting source must use http or https."
  ),
  pagePath: z.string().trim().max(500).optional(),
  entityType: z.enum(["saint", "tradition", "place"]).optional(),
  entitySlug: z.string().trim().max(200).optional()
});

export type FeedbackNote = z.infer<typeof feedbackNoteSchema>;

/** The reference of a note that is in the inbox already. */
export async function findFeedbackReference(submissionKey: string) {
  const submission = await db.feedbackSubmission.findUnique({
    where: { submissionKey },
    select: { id: true }
  });
  return submission ? toReference(submission.id) : undefined;
}

/** Puts a note into the inbox and returns its reference. The same note sent twice, even at once, is kept once. */
export async function saveFeedback(feedback: FeedbackNote, context: FeedbackContext | null) {
  const submission = await db.feedbackSubmission.upsert({
    where: { submissionKey: feedback.submissionKey },
    update: {},
    create: {
      submissionKey: feedback.submissionKey,
      category: feedback.category,
      message: feedback.message,
      supportingSourceUrl: feedback.supportingSourceUrl,
      submitterName: feedback.name,
      submitterEmail: feedback.replyTo,
      pagePath: context?.pagePath,
      pageTitle: context?.pageTitle,
      entityType: context?.entityType,
      entityId: context?.entityId,
      entitySlug: context?.entitySlug
    },
    select: { id: true }
  });
  return toReference(submission.id);
}

/** What somebody is shown when they are thanked, and can name when they write again. */
function toReference(id: string) {
  return id.slice(-8).toUpperCase();
}
