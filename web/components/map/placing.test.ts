import assert from "node:assert/strict";
import { test } from "node:test";
import { placeNames, placePictures, shared, square } from "./placing";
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
    assert.equal(shared(frame, taken[0]), 0, `picture ${index} covers the title`);
    frames.slice(index + 1).forEach((other) => assert.equal(shared(frame, other), 0));
  });
});

test("the same places always make the same map", () => {
  assert.deepEqual(placePictures(places, { size: 112, room }), placePictures(places, { size: 112, room }));
});

test("a name hangs above, unless something is in the way", () => {
  const mark = { name: "Puri", at: { x: 450, y: 500 }, size: 100 };
  const above = { x: 380, y: 380, width: 140, height: 70 };
  assert.deepEqual(placeNames([mark], { room, letter: 40 }), ["above"]);
  assert.deepEqual(placeNames([mark], { room, letter: 40, pictures: [above] }), ["below"]);
});

test("names at the edge of the map run inwards", () => {
  const [side] = placeNames([{ name: "Thiruvananthapuram", at: { x: 60, y: 900 }, size: 100 }], { room, letter: 30 });
  assert.equal(side, "above-right");
});

test("names that are seen together keep apart", () => {
  const marks = ["Girnar", "Junagadh"].map((name) => ({ name, at: { x: 450, y: 400 }, size: 70 }));
  const [one, other] = placeNames(marks, { room, letter: 38, together: true });
  assert.notEqual(one, other);
});
