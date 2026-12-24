import { NextResponse } from "next/server";
import {
  getMediaStorageBackend,
  getPublicMediaUrl,
  getStoredMediaFile,
  isVideoStorageKey,
  normalizeStorageKey,
  openStoredVideo
} from "@/lib/media-storage";

export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  try {
    const { key } = await params;
    const storageKey = normalizeStorageKey(key.join("/"));

    if (getMediaStorageBackend() === "s3") {
      return NextResponse.redirect(getPublicMediaUrl(storageKey), 308);
    }

    if (isVideoStorageKey(storageKey)) return await answerVideo(storageKey, request.headers.get("range"));

    const media = await getStoredMediaFile(storageKey);

    return new Response(new Uint8Array(media.body), {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Type": media.contentType,
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return NextResponse.json({ error: "Media not found." }, { status: 404 });
  }
}

async function answerVideo(storageKey: string, range: string | null) {
  const { part, size, stream } = await openStoredVideo(storageKey, range);
  const headers = new Headers({ "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff" });
  if (part === null) {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }

  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Content-Type", "video/mp4");
  headers.set("Content-Length", String(part ? part.end - part.start + 1 : size));
  if (part) headers.set("Content-Range", `bytes ${part.start}-${part.end}/${size}`);
  return new Response(stream, { status: part ? 206 : 200, headers });
}
