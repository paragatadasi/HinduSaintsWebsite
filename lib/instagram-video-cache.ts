import { db } from "@/lib/db";
import { getInstagramVideoUrl } from "@/lib/instagram";
import { saveVideoStream } from "@/lib/media-storage";

type CacheInstagramVideoInput = {
  fileNamePrefix: string;
  instagramItemId: string;
  rawPayloadJson?: unknown;
};

/**
 * Keeps the site's own copy of a reel's video, because Instagram's address expires within days.
 * A video that cannot be fetched leaves the post as it is; "Re-fetch incomplete" tries again.
 */
export async function cacheInstagramVideo({ fileNamePrefix, instagramItemId, rawPayloadJson }: CacheInstagramVideoInput) {
  const sourceUrl = getInstagramVideoUrl(rawPayloadJson);
  if (!sourceUrl) {
    await db.instagramItem.update({ where: { id: instagramItemId }, data: { videoWithheld: true } });
    return false;
  }

  try {
    const response = await fetch(sourceUrl, { cache: "no-store" });
    if (!response.ok || !response.body) throw new Error(`${response.status} ${response.statusText}`);
    const stored = await saveVideoStream({ body: response.body, fileName: fileNamePrefix, folder: "instagram-video" });
    await db.instagramItem.update({
      where: { id: instagramItemId },
      data: { videoUrl: stored.url, videoStorageKey: stored.storageKey, videoWithheld: false }
    });
    return true;
  } catch (error) {
    // The address carries a signature, so it stays out of the log.
    console.warn(`Instagram video of ${fileNamePrefix} could not be stored: ${error instanceof Error ? error.message : "unknown error"}`);
    return false;
  }
}
