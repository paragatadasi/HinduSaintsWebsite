"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { resolveFeedbackContext } from "@/lib/feedback-context";
import { isFeedbackRateLimited } from "@/lib/feedback-rate-limit";
import { feedbackNoteSchema, findFeedbackReference, saveFeedback } from "@/lib/feedback-submission";

export type FeedbackFormState = {
  message: string;
  reference?: string;
  status: "idle" | "success" | "error";
};

const feedbackSchema = feedbackNoteSchema.extend({
  company: z.string().max(0).optional(),
  privacyPolicyAcknowledged: z.literal("accepted", {
    errorMap: () => ({ message: "Please acknowledge the Privacy Policy before sending." })
  })
});

export async function sendFeedback(
  _state: FeedbackFormState,
  formData: FormData
): Promise<FeedbackFormState> {
  const parsed = feedbackSchema.safeParse({
    submissionKey: formData.get("submissionKey"),
    category: formData.get("category"),
    name: emptyToUndefined(formData.get("name")),
    replyTo: emptyToUndefined(formData.get("email")),
    message: formData.get("message"),
    supportingSourceUrl: emptyToUndefined(formData.get("supportingSourceUrl")),
    pagePath: emptyToUndefined(formData.get("page")),
    entityType: emptyToUndefined(formData.get("entityType")),
    entitySlug: emptyToUndefined(formData.get("entitySlug")),
    company: emptyToUndefined(formData.get("company")),
    privacyPolicyAcknowledged: formData.get("privacyPolicyAcknowledged")
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Please check the feedback form and try again."
    };
  }

  const existingReference = await findFeedbackReference(parsed.data.submissionKey);
  if (existingReference) {
    return {
      status: "success",
      message: "Thank you. Your feedback was received by the editorial team.",
      reference: existingReference
    };
  }

  const requestHeaders = await headers();
  if (isFeedbackRateLimited(requestHeaders)) {
    return {
      status: "error",
      message: "Too many feedback notes were submitted recently. Please try again in a few minutes."
    };
  }

  const feedback = parsed.data;
  const context = await resolveFeedbackContext({
    entityType: feedback.entityType,
    entitySlug: feedback.entitySlug,
    pagePath: feedback.pagePath
  });

  try {
    return {
      status: "success",
      message: "Thank you. Your feedback was received by the editorial team.",
      reference: await saveFeedback(feedback, context)
    };
  } catch (error) {
    console.error("Feedback submission failed", error);
    return {
      status: "error",
      message: "Feedback could not be saved right now. Please try again shortly."
    };
  }
}

function emptyToUndefined(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}
