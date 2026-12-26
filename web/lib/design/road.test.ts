import assert from "node:assert/strict";
import { test } from "node:test";
import { endOf, momentAt, roadOf, startOf, stretchAt } from "./road";

const over = [0, 0, 200, 0], window = { height: 800, over };
const road = roadOf({ places: 3, ...window });

test("a longer text gives its place a longer stay", () => {
  const stay = (place: number) => endOf(road, place) - startOf(road, place);
  assert.equal(Math.round(stay(2) - stay(1)), 200);
  assert.equal(startOf(road, 0), 0);
});

test("the road has no gaps", () => {
  road.slice(1).forEach((stretch, index) => assert.equal(stretch.from, road[index].to));
  assert.equal(stretchAt(road, 1e9).stretch.place, 3);
});

test("the land never jumps between two places", () => {
  let before = momentAt(road, 0, window);
  for (let y = 1; y < road.at(-1)!.to; y += 1) {
    const now = momentAt(road, y, window);
    assert.ok(now.at >= before.at && now.at - before.at < 0.01, `at ${y}`);
    for (const place of [0, 1, 2, 3]) assert.ok(Math.abs((now.risen[place] ?? 0) - (before.risen[place] ?? 0)) < 0.02 || place === 0 || place > 3, `the deity at ${place} jumps at ${y}`);
    before = now;
  }
  assert.equal(before.at, 3);
});

test("words are read where they belong, and never two at once", () => {
  for (const place of [0, 1, 2, 3]) assert.deepEqual(momentAt(road, startOf(road, place), window).words[place], { seen: 1, up: 0, off: 0 });
  for (let y = 0; y < road.at(-1)!.to; y += 7) assert.ok(Object.values(momentAt(road, y, window).words).filter(({ seen }) => seen > 0).length < 2, `at ${y}`);
  assert.equal(momentAt(road, endOf(road, 2), window).words[2].up, 200, "the whole text has been seen before the way goes on");
});

test("with less movement one place gives way to the next", () => {
  const calm = roadOf({ places: 3, ...window, calm: true });
  for (let y = 0; y < calm.at(-1)!.to; y += 5) assert.ok(Number.isInteger(momentAt(calm, y, { ...window, calm: true }).at));
});
