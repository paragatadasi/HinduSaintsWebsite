/**
 * Stands in front of the preview stage. A build with drafts asks everybody for the password in PREVIEW_PASSWORD, and
 * lets nobody in while none is set. A live build has no drafts and no gate. See lib/stage.ts.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isPreview } from "@/lib/stage";

export function proxy(request: NextRequest) {
  if (!isPreview) return NextResponse.next();
  if (process.env.NODE_ENV !== "development" && !knowsPassword(request.headers.get("authorization"))) {
    return new NextResponse("This is a preview. Please enter its password.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Hindu saints preview", charset="UTF-8"', "Cache-Control": "no-store" }
    });
  }
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

function knowsPassword(authorization: string | null) {
  const password = process.env.PREVIEW_PASSWORD;
  const [scheme, value] = authorization?.split(" ") ?? [];
  if (!password || scheme !== "Basic" || !value) return false;
  // Any name will do. Only the password after the colon counts.
  const given = Buffer.from(value, "base64").toString("utf8").replace(/^[^:]*:/, "");
  return timingSafeEqual(digest(given), digest(password));
}

const digest = (text: string) => createHash("sha256").update(text).digest();
