/**
 * Two stages.
 *
 *   live     only what is published. The default of every production build.
 *   preview  drafts too, marked as drafts, never indexed, and behind a password outside a developer's own computer
 *            (proxy.ts). The default of `npm run dev`.
 *
 * Nothing else decides whether a draft may be seen.
 */
export type Stage = "live" | "preview";

export const stage: Stage = process.env.SITE_STAGE === "preview" || process.env.SITE_STAGE === "live"
  ? process.env.SITE_STAGE
  : process.env.NODE_ENV === "development" ? "preview" : "live";

export const isPreview = stage === "preview";
