import assert from "node:assert/strict";
import { test } from "node:test";
import { across, follow, nearest, risesAt, through, type Point } from "./lens";

const PITCH = 40;
/** Lines of so many faces, one below the other. */
const crowd = (...lines: number[]): Point[] => lines.flatMap((count, line) => Array.from({ length: count }, (_, column) => ({ x: (column + 0.5) * PITCH, y: (line + 0.5) * 50 })));

test("the lens enlarges the face in its middle, moves its neighbours aside and leaves the far ones alone", () => {
  const [middle, beside, far] = [{ x: 200, y: 25 }, { x: 240, y: 25 }, { x: 600, y: 25 }].map((face) => through(face, { x: 200, y: 25 }, PITCH, 1));
  assert.deepEqual(middle, { x: 0, y: 0, scale: 1.7 });
  assert.ok(beside.x > 15 && beside.x < 24 && beside.y === 0 && beside.scale > 1.5 && beside.scale < 1.7);
  assert.ok(far.x < 0.1 && far.scale < 1.001);
  assert.deepEqual(through({ x: 240, y: 25 }, { x: 200, y: 25 }, PITCH, 0), { x: 0, y: 0, scale: 1 });
});

test("the lens never moves anybody past anybody else, so the nearest one stays the nearest", () => {
  const faces = crowd(12, 12, 12, 12, 12);
  for (const at of [{ x: 211, y: 118 }, { x: 239, y: 101 }, { x: 3, y: 2 }]) {
    const seen = faces.map((face) => { const { x, y } = through(face, at, PITCH, 1); return { x: face.x + x, y: face.y + y }; });
    assert.equal(nearest(seen, at, Infinity), nearest(faces, at, Infinity));
  }
});

test("a point means the nearest face, and nobody when it is beside the crowd", () => {
  const faces = crowd(3, 1);
  assert.equal(nearest(faces, { x: 55, y: 30 }, 48), 1);
  assert.equal(nearest(faces, { x: 20, y: 90 }, 48), 3);
  assert.equal(nearest(faces, { x: 170, y: 25 }, 48), undefined);
});

test("up and down lead to the face closest to this one in the next line", () => {
  const faces = crowd(5, 3, 5);
  assert.equal(across(faces, 2, 1), 7);
  assert.equal(across(faces, 4, 1), 7);
  assert.equal(across(faces, 7, 1), 10);
  assert.equal(across(faces, 10, -1), 7);
  assert.equal(across(faces, 12, 1), undefined);
  assert.equal(across(faces, 0, -1), undefined);
});

test("a cover rises above a finger, stays on the screen, and finds another place near the upper edge", () => {
  const cover = { wide: 150, high: 180 }, room = { left: 8, top: 108, right: 382, bottom: 836 };
  const rises = (x: number, y: number, hand: boolean, { face = y, bottom = room.bottom } = {}) => risesAt({ x, y }, { x, y: face }, cover, 64, { ...room, bottom }, hand);
  assert.deepEqual(rises(200, 600, true), { x: 200, y: 446 });
  assert.deepEqual(rises(20, 600, true), { x: 83, y: 446 });
  assert.deepEqual(rises(380, 600, true), { x: 307, y: 446 });
  // Whoever points a little below or above a face still sees it.
  assert.deepEqual(rises(200, 600, true, { face: 580 }), { x: 200, y: 426 });
  assert.deepEqual(rises(200, 600, true, { face: 620 }), { x: 200, y: 446 });
  // Beside a finger, on the side with more room, and below a pointer.
  assert.deepEqual(rises(100, 250, true), { x: 239, y: 250 });
  assert.deepEqual(rises(340, 130, true), { x: 201, y: 198 });
  assert.deepEqual(rises(200, 250, false), { x: 200, y: 404 });
  assert.deepEqual(rises(200, 250, false, { face: 270 }), { x: 200, y: 424 });
  // A window so low that there is no room above or below.
  assert.deepEqual(rises(100, 250, false, { bottom: 400 }), { x: 239, y: 250 });
});

test("following arrives at the same place, however many pictures a second there are", () => {
  const after = (pictures: number) => Array.from({ length: pictures }).reduce<number>((at) => at + (1 - at) * follow(26, 0.1 / pictures), 0);
  assert.ok(Math.abs(after(6) - after(12)) < 1e-9);
});
