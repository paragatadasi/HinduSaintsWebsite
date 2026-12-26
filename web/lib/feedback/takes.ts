/**
 * Whether there is somebody to write to. A live build without an inbox (FEEDBACK_URL, see README.md) offers no form, and
 * *Contact us* leads to the one of hindusaints.org. next.config.ts decides it when the site is built.
 */
export const takesFeedback = process.env.SITE_FEEDBACK === "yes";
