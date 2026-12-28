import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";

// The stage is read once, when the gate is loaded.
Object.assign(process.env, { SITE_STAGE: "preview", NODE_ENV: "production" });
const { proxy } = await import("./proxy");

const PASSWORD = "ponds & lotus: 1";
const basic = (password: string) => ({ authorization: `Basic ${Buffer.from(`anybody:${password}`).toString("base64")}` });
const ask = (path: string, headers: Record<string, string> = {}) => proxy(new NextRequest(`https://preview.example${path}`, { headers })).status;

test("the preview opens with its password, and is not indexed", () => {
  process.env.PREVIEW_PASSWORD = PASSWORD;
  const response = proxy(new NextRequest("https://preview.example/", { headers: { host: "preview.example", ...basic(PASSWORD) } }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
});

test("without it, pages, pictures and films stay closed", () => {
  process.env.PREVIEW_PASSWORD = PASSWORD;
  const host = { host: "preview.example" };
  for (const path of ["/", "/stories/a-draft", "/art/posters/a.webp", "/films/a.mp4", "/_next/image?url=%2Fart%2Fa.webp&w=640&q=75"]) {
    assert.equal(ask(path, host), 401, path);
    assert.equal(ask(path, { ...host, ...basic("wrong") }), 401, path);
    assert.equal(ask(path, { ...host, authorization: "Basic" }), 401, path);
  }
});

test("nobody gets in while no password is set", () => {
  delete process.env.PREVIEW_PASSWORD;
  assert.equal(ask("/", { host: "preview.example", ...basic("") }), 401);
});

test("the image service, which has no host, reaches pictures and nothing else", () => {
  process.env.PREVIEW_PASSWORD = PASSWORD;
  assert.equal(ask("/art/posters/a.webp"), 200);
  assert.equal(ask("/media/media/a.jpg"), 200);
  assert.equal(ask("/stories/a-draft"), 401);
  assert.equal(ask("/art/../stories/a-draft"), 401);
});
