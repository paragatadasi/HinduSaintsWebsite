import assert from "node:assert/strict";
import { test } from "node:test";
import { sideways } from "./sideways";

/** What a trackpad says, sixty times a second: how often the hand is understood to go sideways. */
const felt = (deltas: Array<[x: number, y: number]>, aside = sideways(), from = 0) => deltas.filter(([deltaX, deltaY], index) => aside({ deltaX, deltaY, timeStamp: from + index * 16 })).length;

const again = (times: number, x: number, y: number) => Array.from({ length: times }, (): [number, number] => [x, y]);

test("a slow hand that scrolls the page and slips a little to the side does not turn anything", () => {
  const slow: Array<[number, number]> = [[1, 0], [0, 1], [0, 1], [-1, 1], [0, 0], [1, 0], [0, 1], [0, 2], [1, 1], [0, 1], [-1, 0], [0, 1], [0, 1], [1, 0], [0, 1]];
  assert.equal(felt([...slow, ...slow, ...slow]), 0);
});

test("whoever goes sideways is understood after a few pixels, also slowly", () => {
  assert.equal(felt([[9, 0]]), 1);
  assert.equal(felt(again(20, 2, 0)) >= 15, true);
  assert.equal(felt(again(20, -4, 1)) >= 17, true);
});

test("a hand that has scrolled the page can turn the cards right afterwards", () => {
  const aside = sideways();
  assert.equal(felt(again(12, 0, 20), aside), 0);
  assert.equal(felt(again(40, 10, 1), aside, 12 * 16) > 15, true);
});

test("two directions at once turn nothing", () => assert.equal(felt(again(30, 6, 6)), 0));
