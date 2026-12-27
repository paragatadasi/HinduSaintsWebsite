import assert from "node:assert/strict";
import { test } from "node:test";
import { inSight, isLarge, pageFor } from "./page-turning";

test("the arrows go from page to page and stop at both ends", () => {
  assert.equal(pageFor("ArrowRight", 3, 14), 4);
  assert.equal(pageFor("ArrowLeft", 3, 14), 2);
  assert.equal(pageFor("ArrowRight", 13, 14), 13);
  assert.equal(pageFor("ArrowLeft", 0, 14), 0);
  assert.equal(pageFor("Home", 9, 14), 0);
  assert.equal(pageFor("End", 9, 14), 13);
  assert.equal(pageFor("a", 9, 14), undefined);
});

test("a large picture comes alone, and then its neighbours", () => {
  const large = (at: number, come: number[]) => Array.from({ length: 9 }, (_, index) => index).filter((index) => isLarge(index, at, new Set(come)));
  assert.deepEqual(large(4, []), [4]);
  assert.deepEqual(large(4, [4]), [3, 4, 5]);
  // On the next page, whatever is there stays, and only what is new is asked for once this one has come.
  assert.deepEqual(large(5, [3, 4]), [3, 4, 5]);
  assert.deepEqual(large(5, [3, 4, 5]), [3, 4, 5, 6]);
  // Whoever hurries to the end loads nothing on the way.
  assert.deepEqual(large(8, [3, 4, 5]), [8]);
});

test("the row moves only as far as it must", () => {
  // Pages of 100 and gaps of 10 in a window of 400, with 20 on both sides.
  const page = (index: number) => ({ left: 20 + index * 110, width: 100 });
  assert.equal(inSight(0, 400, 20, page(0)), 0);
  assert.equal(inSight(0, 400, 20, page(2)), 0);
  assert.equal(inSight(0, 400, 20, page(5)), 290);
  assert.equal(inSight(500, 400, 20, page(5)), 500);
  assert.equal(inSight(700, 400, 20, page(5)), 550);
});
