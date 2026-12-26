import assert from "node:assert/strict";
import { test } from "node:test";
import { cutAt } from "./lines";

const text = [{ top: 100, height: 75, line: 25 }, { top: 195, height: 100, line: 25 }];

test("a text ends below a whole line", () => {
  assert.equal(cutAt(text, 160), 150);
  assert.equal(cutAt(text, 175), 175);
  assert.equal(cutAt(text, 260), 245);
  assert.equal(cutAt(text, 400), 295);
});

test("a paragraph is not begun for one line", () => {
  assert.equal(cutAt(text, 230), 175);
  assert.equal(cutAt(text, 130), 125, "only the first one is, because there would be nothing else");
  assert.equal(cutAt([text[0], { top: 195, height: 25, line: 25 }], 225), 220, "a paragraph of one line is whole");
});

test("a title is never cut", () => {
  const page = [{ top: 13, height: 24, line: 24 }, ...text];
  assert.equal(cutAt(page, 60, 95), 95);
  assert.equal(cutAt(page, 130, 95), 125);
});
