import assert from "node:assert/strict";
import { test } from "node:test";
import { placePictures, shared, square } from "./placing";
import type { Frame, Spot } from "./projection";

const room: Frame = { x: 0, y: 0, width: 900, height: 1000 };
/** Five places close together and two alone, as around Pune and Kolkata. */
const places: Spot[] = [{ x: 200, y: 600 }, { x: 206, y: 604 }, { x: 214, y: 590 }, { x: 190, y: 640 }, { x: 230, y: 570 }, { x: 620, y: 480 }, { x: 320, y: 60 }];

test("pictures cover neither each other nor their own places, and stay on the sheet", () => {
  const taken: Frame[] = [{ x: 0, y: 0, width: 240, height: 200 }];
  const frames = placePictures(places, { size: 112, room, points: places, taken }).map((at) => square(at, 112));
  frames.forEach((frame, index) => {
    assert.ok(frame.x >= 0 && frame.y >= 0 && frame.x + 112 <= 900 && frame.y + 112 <= 1000);
    assert.equal(shared(frame, square(places[index], 10)), 0, `picture ${index} covers its place`);
    assert.equal(shared(frame, taken[0]), 0, `picture ${index} covers the words`);
    frames.slice(index + 1).forEach((other) => assert.equal(shared(frame, other), 0));
  });
});

test("the same places always make the same map", () => {
  assert.deepEqual(placePictures(places, { size: 112, room }), placePictures(places, { size: 112, room }));
});
