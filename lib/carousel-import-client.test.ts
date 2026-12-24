import assert from "node:assert/strict";
import test from "node:test";
import { comparableJson } from "./carousel-import-client";
test("read-back compares JSONB object keys while preserving ordered text/image blocks", () => {
  const submitted = { blocks: [{ id: "a", text: "First\nline" }, { id: "b", text: "Second" }], caption: "Exact caption" };
  assert.equal(comparableJson(submitted), comparableJson({ caption: "Exact caption", blocks: submitted.blocks }));
  assert.notEqual(comparableJson(submitted), comparableJson({ ...submitted, blocks: [...submitted.blocks].reverse() }));
  assert.notEqual(comparableJson(submitted), comparableJson({ ...submitted, caption: "Changed caption" }));
});
