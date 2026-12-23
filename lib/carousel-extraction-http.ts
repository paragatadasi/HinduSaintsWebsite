import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "./admin-access";
import { hasCapability, type Capability } from "./permissions";
import { canViewSaintWithRoles } from "./admin-saint-access";
import { intakeWriteOriginAllowed } from "./museum-intake-domain";
import { boundedIntakeBody } from "./museum-intake-api";
import { CarouselExtractionError } from "./carousel-extractions";

type Actor = NonNullable<Awaited<ReturnType<typeof getAdminUser>>>;

export async function assertExtractionSaintVisible(actor: Actor, saintId: string) {
  const { db } = await import("./db");
  const saint = await db.saint.findUnique({ where: { id: saintId }, select: { teamVisibility: true } });
  if (!saint || !canViewSaintWithRoles(actor.roles, saint)) throw new CarouselExtractionError(404, "Saint not found.");
}

export function extractionError(error: unknown) {
  let status = 500, message = "The extraction request could not be completed.";
  if (error instanceof CarouselExtractionError) { status = error.status; message = error.message; }
  else if (error instanceof z.ZodError) { status = 400; message = error.issues.map(issue => issue.path.join(".") + " " + issue.message).join("\n"); }
  else if (error instanceof SyntaxError) { status = 400; message = "Send valid JSON."; }
  else if (error && typeof error === "object" && "status" in error && error.status === 413) {
    status = 413; message = "The extraction exceeds the request size limit.";
  } else if (error && typeof error === "object" && "code" in error && ["P2034", "P2002", "P2003"].includes(String(error.code))) {
    status = 409; message = "The source or review changed. Fetch the latest data and retry.";
  }
  return { status, error: message };
}

export async function extractionHttp(request: Request, capability: Capability | null, operation: (actor: Actor) => Promise<unknown>) {
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "Vary": "Cookie" };
  try {
    const actor = await getAdminUser();
    if (!actor?.active) throw new CarouselExtractionError(401, "Sign in to continue.");
    if (!hasCapability(actor.roles, "view_instagram_review") || (capability && !hasCapability(actor.roles, capability))) {
      throw new CarouselExtractionError(403, "Instagram editorial review access is required.");
    }
    if (request.method !== "GET") {
      if (!intakeWriteOriginAllowed(request.url, request.headers.get("origin"), request.headers.get("host"), process.env.AUTH_URL || process.env.NEXTAUTH_URL)) {
        throw new CarouselExtractionError(403, "Reload the review before saving.");
      }
      if (!request.headers.get("content-type")?.startsWith("application/json")) throw new CarouselExtractionError(415, "Send this request as JSON.");
    }
    return NextResponse.json(await operation(actor), { headers });
  } catch (error) {
    const failure = extractionError(error);
    return NextResponse.json({ error: failure.error }, { status: failure.status, headers });
  }
}

export async function extractionJson(request: Request) {
  return JSON.parse((await boundedIntakeBody(request, 2 * 1024 * 1024)).toString("utf8")) as unknown;
}
