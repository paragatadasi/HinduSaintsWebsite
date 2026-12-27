import assert from "node:assert/strict";
import { test } from "node:test";
import { savesData, spare, spared } from "./saves-data";

test("only a phone that says so counts as slow, and gets smaller landscapes", () => {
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
    const picture = { sizes: "220vw" } as HTMLImageElement;
    spare(picture, 800);
    assert.equal(picture.sizes, "520px");
    say({ effectiveType: "4g" });
    spare(picture, 400);
    assert.equal(picture.sizes, "520px", "nothing is touched on a good way");
  } finally {
    if (known) Object.defineProperty(globalThis, "navigator", known);
  }
});

test("what a picture says about its width gets smaller, and its conditions stay", () => {
  assert.equal(spared("(max-aspect-ratio: 9/10) 220vw, 120vw"), "(max-aspect-ratio: 9/10) 143vw, 78vw");
});
