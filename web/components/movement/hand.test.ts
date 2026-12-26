import assert from "node:assert/strict";
import { test } from "node:test";
import { pushes } from "./hand";

/** What a trackpad says, sixty times a second. */
const said = (feel: ReturnType<typeof pushes>, deltas: number[], from = 0) => deltas.flatMap((by, index) => feel(by, from + index * 16) || []);
/** Fingers push, and then it rolls on by itself. */
const PUSH = [2, 6, 14, 26, 38, 44, 40, 33, 27, 22, 18, 15, 12, 10, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];

test("one push on a trackpad is one step, however long it rolls on", () => {
  assert.deepEqual(said(pushes(), PUSH), [1]);
  assert.deepEqual(said(pushes(), PUSH.map((by) => -by)), [-1]);
});

test("a slow one counts too, and a trembling finger does not", () => {
  assert.deepEqual(said(pushes(), Array(14).fill(3)), [1]);
  assert.deepEqual(said(pushes(), [3, -2, 4, -3, 2, -4]), []);
});

test("a second push is felt while the first one still rolls, and after a pause", () => {
  const feel = pushes();
  assert.deepEqual(said(feel, [...PUSH, ...PUSH]), [1, 1]);
  assert.deepEqual(said(feel, PUSH.map((by) => -by), 5000), [-1]);
});
