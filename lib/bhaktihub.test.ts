import assert from "node:assert/strict";
import test from "node:test";
import { readConsent, saveConsent, trackPage } from "./bhaktihub";

test("only consented public page views reach BhaktiHub, without queries, identity or referrer", (t) => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const originalFetch = globalThis.fetch;
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, "localStorage", storage);
    else Reflect.deleteProperty(globalThis, "localStorage");
    Reflect.deleteProperty(globalThis, "location");
    globalThis.fetch = originalFetch;
  });
  const values = new Map([["hindu-saints.cookie-notice", "2026-08"]]);
  const hits: {url: string; request: RequestInit}[] = [];
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value)
  } });
  Object.assign(globalThis, {
    location: { origin: "https://hindusaints.org" },
    fetch: async (url: string, request: RequestInit) => {
      hits.push({url, request});
      return new Response();
    }
  });

  assert.equal(readConsent(), null);
  trackPage("/map");
  const vid = saveConsent(true);
  assert.ok(vid);
  for (const path of ["/admin", "/museumadmin", "/vrindavanadmin", "/auth", "/api", "/unknown"]) {
    trackPage(path);
  }
  trackPage("/saints/example?email=private#token");
  saveConsent(false);
  trackPage("/map");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].url, "https://bhaktihub.io/t/collect");
  assert.equal(hits[0].request.credentials, "omit");
  assert.equal(hits[0].request.referrerPolicy, "no-referrer");
  assert.deepEqual(JSON.parse(String(hits[0].request.body)), {
    k: "2ba8ad04bb036e5f28c371f7", vid, type: "pageview",
    path: "/saints/example", url: "https://hindusaints.org/saints/example"
  });
  assert.equal(readConsent(), "decline");
  assert.notEqual(saveConsent(true), vid);
  Object.assign(globalThis, {location: {origin: "http://localhost:3000"}});
  trackPage("/map");
  Object.assign(globalThis, {location: {origin: "https://hindusaints.org"}});
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("blocked"); } });
  assert.equal(saveConsent(true), null);
  trackPage("/map");
  assert.equal(hits.length, 1);
});
