import assert from "node:assert/strict";
import { test } from "node:test";
import { drawLives, isOnLine, positionOf, yearAt } from "./lives";

test("the line begins with a round half century and ends with the last year", () => {
  const { stretches, length } = drawLives([{ from: 1836, to: 1886 }, { from: 1853, to: 1920 }]);
  assert.deepEqual(stretches, [{ from: 1800, to: 1920, at: 1 }]);
  assert.equal(length, 121);
});

test("a life takes the first row with room, and a little air stays between two", () => {
  const { strokes, rows } = drawLives([{ from: 1800, to: 1850 }, { from: 1855, to: 1900 }, { from: 1870, to: 1870 }, { from: 1862, to: 1900 }]);
  assert.deepEqual(strokes.map((stroke) => stroke!.row), [0, 1, 2, 0]);
  assert.equal(rows, 3);
  assert.deepEqual([strokes[0], strokes[2]].map((stroke) => [stroke!.at, stroke!.long]), [[1, 50], [71, 0]]);
});

test("without a year there is no stroke, and without any life no line", () => {
  assert.deepEqual(drawLives([{}, { from: 1900, to: 1950 }]).strokes.map(Boolean), [false, true]);
  assert.equal(drawLives([{}]).length, 0);
});

test("a time in which nobody is known is folded", () => {
  const { stretches, length } = drawLives([{ from: -563, to: -483 }, { from: 1450, to: 1520 }, { from: 1600, to: 2020 }]);
  assert.deepEqual(stretches, [{ from: -600, to: -450, at: 1 }, { from: 1450, to: 2020, at: 175 }]);
  assert.equal(length, 745);
  assert.equal(positionOf(stretches, 1500), 225);
  // The arrow keys cross the fold with one step, in both directions.
  assert.deepEqual([yearAt(stretches, 151), yearAt(stretches, 152, 151), yearAt(stretches, 174, 175)], [-450, 1450, -450]);
});

test("the first position means all eras, and every year is found again", () => {
  const { stretches, length } = drawLives([{ from: 1267, to: 1317 }, { from: 1398, to: 2024 }]);
  assert.equal(yearAt(stretches, 0), undefined);
  assert.deepEqual([yearAt(stretches, 1), yearAt(stretches, length)], [1250, 2024]);
  for (const year of [1250, 1317, 1872, 2024]) assert.equal(yearAt(stretches, positionOf(stretches, year)), year);
});

test("a year in an address counts only if the line has it", () => {
  const drawing = drawLives([{ from: 1267, to: 1317 }, { from: 1836, to: 1886 }]);
  assert.deepEqual([1249, 1250, 1350, 1351, 1799, 1800, 1886, 1887, NaN].map((year) => isOnLine(drawing, year)), [false, true, true, false, false, true, true, false, false]);
  assert.equal(isOnLine(drawLives([]), 1900), false);
});

test("centuries are named as long as there is room for them", () => {
  const near = drawLives([{ from: 1450, to: 1568 }, { from: 1621, to: 1700 }, { from: 1814, to: 2024 }]);
  assert.deepEqual(near.centuries.map(({ century }) => century), [15, 16, 17, 18, 19, 20]);
  const far = drawLives(Array.from({ length: 30 }, (_, index) => ({ from: -600 + index * 90, to: -540 + index * 90 })));
  assert.deepEqual(far.centuries.map(({ century }) => century), [-4, -1, 3, 6, 9, 12, 15, 18, 21]);
});

test("the ruler has a large tick for each century and small ones between them", () => {
  const { ticks } = drawLives([{ from: 1840, to: 2010 }]);
  assert.deepEqual(ticks.large, [1, 101, 201]);
  assert.equal(ticks.small.length, 22);
});
