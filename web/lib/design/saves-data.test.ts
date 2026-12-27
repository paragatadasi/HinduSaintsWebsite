import assert from "node:assert/strict";
import { test } from "node:test";
import { savesData } from "./saves-data";

test("only a phone that says so counts as slow", () => {
  const known = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const say = (connection?: object) => {
    Object.defineProperty(globalThis, "navigator", { value: { connection }, configurable: true });
    return savesData();
  };
  try {
    assert.equal(say(), false);
    assert.equal(say({ effectiveType: "4g", saveData: false }), false);
    assert.equal(say({ effectiveType: "4g", saveData: true }), true);
    for (const effectiveType of ["3g", "2g", "slow-2g"]) assert.equal(say({ effectiveType, saveData: false }), true, effectiveType);
  } finally {
    if (known) Object.defineProperty(globalThis, "navigator", known);
  }
});
