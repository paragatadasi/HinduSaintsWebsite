import assert from "node:assert/strict";
import { test } from "node:test";
import { above, floatingLights } from "./floating";

test("the lights are the same on every visit, and no two stand in one place", () => {
  assert.deepEqual(floatingLights(48), floatingLights(48));
  assert.equal(new Set(floatingLights(72).map(({ x }) => x)).size, 72);
});

test("no light crosses a face", () => {
  const figure = { x: 69, y: 40, width: 19 };
  for (const { x, from } of floatingLights(72, above(figure))) assert.ok(x < figure.x || x > figure.x + figure.width || from < figure.y);
});
