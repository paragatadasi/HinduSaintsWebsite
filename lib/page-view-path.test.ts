import assert from "node:assert/strict";
import test from "node:test";
import { normalizePageViewPath, normalizeTelemetryPath } from "./page-view-path";

test("normalizes public page paths without retaining query strings or fragments", () => {
  assert.equal(normalizePageViewPath(" /saints/ramana-maharshi/?q=ignored#section "), "/saints/ramana-maharshi");
  assert.equal(normalizePageViewPath("//traditions///advaita/"), "/traditions/advaita");
  assert.equal(normalizePageViewPath("/"), "/");
});

test("rejects non-page and private paths", () => {
  assert.equal(normalizePageViewPath("saints/ramana-maharshi"), null);
  assert.equal(normalizePageViewPath("/admin/analytics"), null);
  assert.equal(normalizePageViewPath("/api/health"), null);
  assert.equal(normalizePageViewPath("/_next/static/app.js"), null);
});

test("limits telemetry to known public route shapes", () => {
  assert.equal(normalizeTelemetryPath("/map?year=1600"), "/map");
  assert.equal(normalizeTelemetryPath("/places"), "/places");
  assert.equal(normalizeTelemetryPath("/saints/ramana-maharshi"), "/saints/ramana-maharshi");
  assert.equal(normalizeTelemetryPath("/sampradayas/advaita"), "/sampradayas/advaita");
  assert.equal(normalizeTelemetryPath("/places/tiruvannamalai/extra"), null);
  assert.equal(normalizeTelemetryPath("/invented/high-cardinality-path"), null);
});

test("knows the pages of the new website, and no invented ones", () => {
  for (const path of [
    "/stories", "/journal", "/timeline", "/experiences", "/lives-intertwined", "/search",
    "/stories/the-potters-test", "/journal/a-living-tradition", "/collections/navaratri", "/experiences/lotus-pond", "/sit/sri-mirabai",
    "/saints/sri-mirabai/connections", "/places/vrindavan/traditions", "/traditions/vaishnava/saints"
  ]) assert.equal(normalizeTelemetryPath(path), path);
  assert.equal(normalizeTelemetryPath("/search?q=somebody"), "/search");
  for (const path of ["/stories/a/b", "/stories/%20", "/journey", "/saints/sri-mirabai/invented", "/design"]) assert.equal(normalizeTelemetryPath(path), null);
});
