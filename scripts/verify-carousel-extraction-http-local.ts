import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const database = new URL(process.env.DATABASE_URL ?? "http://invalid");
const base = new URL(process.env.CAROUSEL_EXTRACTION_TEST_URL ?? "http://invalid");
const local = (host: string) => ["localhost", "127.0.0.1", "[::1]"].includes(host);
if (!local(database.hostname) || !database.pathname.startsWith("/carousel_extraction_test_") || !local(base.hostname) || base.protocol !== "http:") {
  throw new Error("Use a disposable local carousel extraction database and HTTP test server.");
}
const { db } = await import("../lib/db");
try {
  const saint = await db.saint.findUniqueOrThrow({ where: { slug: "carousel-fixture" } });
  const original = await db.carouselExtraction.findFirstOrThrow({ where: { saintId: saint.id } });
  const editor = await db.user.findUniqueOrThrow({ where: { email: "extractor@example.invalid" } });
  const contributor = await db.user.create({ data: { email: "denied@example.invalid", roles: ["contributor"] } });
  const tokens = [randomUUID(), randomUUID()];
  await db.session.createMany({ data: [editor, contributor].map((user, index) => ({
    userId: user.id, sessionToken: tokens[index], expires: new Date(Date.now() + 600000)
  })) });
  const api = "/api/admin/carousel-extractions";
  const request = (path: string, token?: string, body?: unknown, origin = base.origin) => fetch(new URL(path, base), {
    method: body === undefined ? "GET" : "POST", headers: {
      ...(token ? { Cookie: "authjs.session-token=" + token } : {}),
      ...(body === undefined ? {} : { Origin: origin, "Content-Type": "application/json" })
    }, ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  assert.equal((await request(api)).status, 401);
  assert.equal((await request(api, tokens[1])).status, 403);
  const candidates = await request(api + "?before=2025-07-29T00:00:00Z", tokens[0]);
  assert.equal(candidates.status, 200);
  assert.equal((await candidates.json()).candidates.length, 2);
  assert.match(candidates.headers.get("cache-control") ?? "", /no-store/);
  const envelope = await (await request(api + "?instagramItemId=" + original.instagramItemId + "&saintId=" + saint.id, tokens[0])).json();
  assert.equal(envelope.saint.birthDateRaw, "preserved");
  const input = {
    clientRequestId: randomUUID(), instagramItemId: original.instagramItemId, saintId: saint.id,
    sourceFingerprint: envelope.sourceFingerprint, extractor: original.extractor, rawOutput: original.rawOutput, document: original.document
  };
  assert.equal((await request(api, tokens[0], input, "https://other.invalid")).status, 403);
  const saved = await request(api, tokens[0], input);
  assert.equal(saved.status, 200, await saved.clone().text());
  const extraction = (await saved.json()).extraction;
  assert.equal((await (await request(api, tokens[0], input)).json()).extraction.id, extraction.id);
  const reviewer = { kind: "agent", name: "independent-review-agent", version: "http-fixture", instructionsVersion: "1" };
  const reviewed = await request(api + "/" + extraction.id + "/reviews", tokens[0], { reviews: [
    { clientRequestId: randomUUID(), componentKey: "missing-component", expectedVersion: 0, decision: "approved", reviewer },
    { clientRequestId: randomUUID(), componentKey: "metadata:location", expectedVersion: 0, decision: "approved", reviewer }
  ] });
  assert.equal(reviewed.status, 200);
  assert.deepEqual((await reviewed.json()).results.map((result: { status: number }) => result.status), [400, 200]);
  const detail = await request(api + "/" + extraction.id, tokens[0]);
  assert.equal(detail.status, 200);
  const readback = await detail.json();
  assert.equal(readback.components.find((component: { key: string }) => component.key === "metadata:location").decision, "approved");
  assert.equal(readback.components.find((component: { key: string }) => component.key === "metadata:dates").decision, "pending");
  assert.equal(await db.biography.count(), 0);
  assert.equal((await db.saint.findUniqueOrThrow({ where: { id: saint.id } })).birthDateRaw, "preserved");
  console.log("Carousel extraction authenticated HTTP verification passed.");
} finally {
  await db.$disconnect();
}
