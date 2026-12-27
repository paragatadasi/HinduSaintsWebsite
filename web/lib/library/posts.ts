/**
 * The post of ours a page grew out of. The sign of Instagram in its opening leads there (components/actions/page-tools.tsx). That
 * is a way to the post and not a source: no page gives ourselves as one (lib/sources.ts). Every address comes from the content,
 * and a page without a post has no sign.
 */
import type { ArchivePost, Source } from "./schema";

const isPost = (source?: Source) => /^https:\/\/www\.instagram\.com\/(?:p|reel)\/[\w-]+\/$/.test(source?.href ?? "");

/** Of a text its `source`. The note of a place or a tradition lists all it rests on instead, and there the first post counts. */
export function postOf({ source, sources = [] }: { source?: Source; sources?: Source[] }) {
  const from = source ?? sources.find(isPost);
  return isPost(from) ? from!.href : undefined;
}

/**
 * Of a saint a post that is about them, and not one that only names them. The archive files each post under whom it is about, the
 * newest first. Whoever has none there has one only where their note says that its source is about them.
 */
export const postAbout = (slug: string, archive: ArchivePost[], note?: { source?: Source; post?: "source" }) =>
  archive.find(({ saints }) => saints.includes(slug))?.href ?? (note?.post && postOf(note));
