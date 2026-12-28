import assert from "node:assert/strict";
import test from "node:test";
import { isKiosk } from "./kiosk-key";

const key = "only-an-example-for-this-test";

test("the entrance screen is known by its key", () => {
  assert.equal(isKiosk(`Bearer ${key}`, key), true);
  assert.equal(isKiosk(`Bearer ${key} `, ` ${key}\n`), true);
});

test("nobody else reads where a saint stands", () => {
  for (const wrong of [null, "", "Bearer ", key, `Basic ${key}`, `Bearer ${key}x`]) assert.equal(isKiosk(wrong, key), false);
});

test("without a proper key on the server the answer is closed to everybody", () => {
  for (const none of [undefined, "", "   ", "true", "short"]) assert.equal(isKiosk(`Bearer ${none ?? ""}`, none), false);
});
