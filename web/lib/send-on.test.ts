import assert from "node:assert/strict";
import { test } from "node:test";
import { copyText, handOver, toSend } from "./send-on";

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", LAPTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const page = { title: "Meera Bai · Hindu Saints", url: "https://hindusaints.org/saints/sri-mirabai" };
const failing = (name: string) => async () => { throw new DOMException("No", name); };

test("a page is sent with its plain address and its name", () => {
  const { origin, pathname } = new URL("https://hindusaints.org/saints/sri-mirabai?utm_source=instagram&fbclid=1#life");
  assert.deepEqual(toSend("Meera *Bai*", { origin, pathname }), page);
});

test("a phone opens its sheet, and nobody hears about it when they close that", async () => {
  const sent: ShareData[] = [];
  assert.equal(await handOver(page, { userAgent: PHONE, share: async (data) => void sent.push(data!), canShare: () => true }), true);
  assert.equal(await handOver(page, { userAgent: PHONE, share: async (data) => void sent.push(data!) }), true, "older ones cannot be asked first");
  assert.deepEqual(sent, [page, page]);
  for (const name of ["AbortError", "InvalidStateError"]) assert.equal(await handOver(page, { userAgent: PHONE, share: failing(name) }), true, name);
});

test("without a sheet the address is copied instead", async () => {
  assert.equal(await handOver(page, { userAgent: PHONE }), false);
  assert.equal(await handOver(page, { userAgent: PHONE, share: failing("NotAllowedError") }), false);
  assert.equal(await handOver(page, { userAgent: PHONE, share: () => assert.fail("it had said no"), canShare: () => false }), false);
  assert.equal(await handOver(page, { userAgent: PHONE, share: async () => {}, canShare: () => { throw new TypeError(); } }), false);
});

test("the sheet of Windows is never opened", async () => {
  assert.equal(await handOver(page, { userAgent: LAPTOP, share: () => assert.fail("it closed a browser"), canShare: () => true }), false);
});

test("only what was copied counts as copied", async () => {
  const copied: string[] = [];
  assert.equal(await copyText(page.url, { userAgent: LAPTOP, clipboard: { writeText: async (text) => void copied.push(text) } }), true);
  assert.deepEqual(copied, [page.url]);
  assert.equal(await copyText(page.url, { userAgent: LAPTOP, clipboard: { writeText: failing("NotAllowedError") } }), false);
  assert.equal(await copyText(page.url, { userAgent: LAPTOP }), false, "a page without https has no clipboard");
});
