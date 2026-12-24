import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { projectKioskMuseum } from "@/lib/kiosk-museum";
import { readMuseumMoveSessionSource, registeredMoveProposal } from "@/lib/museum-move-session-source";
import { readPhysicalLocationView } from "@/lib/museum-physical-locations";

/** The team records moves all day, but a visitor does not need them within seconds. */
const SECONDS = 600;

export const getKioskMuseum = unstable_cache(async () => {
  const view = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return readPhysicalLocationView((client) => readMuseumMoveSessionSource(registeredMoveProposal.version, client), tx, undefined, false);
  }, { isolationLevel: "RepeatableRead", timeout: 60_000, maxWait: 10_000 });
  const ids = [...new Set(view.rows.flatMap((row) => row.saintId ? [row.saintId] : []))];
  const people = await db.saint.findMany({ where: { id: { in: ids } }, select: { id: true, slug: true, displayName: true, status: true } });
  return projectKioskMuseum(view.rows, people, (content) => createHash("sha256").update(content).digest("hex").slice(0, 16));
}, ["kiosk-museum"], { revalidate: SECONDS });
