import assert from "node:assert/strict";
import { test } from "node:test";
import { calm, cameraOver, glide, midway, NEAR, nearOf, nightOver, opened, part, soft, starsFor, waveOf, type Spot } from "./way-in";

const steps = Array.from({ length: 101 }, (_, index) => index / 100);

test("Every curve begins at 0, ends at 1 and never goes back", () => {
  for (const curve of [soft, glide, calm]) {
    const values = steps.map(curve);
    assert.ok(Math.abs(values[0]) < 0.001 && Math.abs(values.at(-1)! - 1) < 0.001);
    assert.ok(values.every((value, index) => !index || value >= values[index - 1] - 0.001));
  }
  assert.equal(part(50, 100, 200), 0);
  assert.equal(part(150, 100, 200), 0.5);
  assert.equal(part(900, 100, 200), 1);
});

test("The curves are the ones of CSS", () => {
  // Read off Chrome, after a quarter, a half and three quarters of the time.
  const near = (curve: (time: number) => number, seen: number[]) => seen.every((value, index) => Math.abs(curve((index + 1) / 4) - value) < 0.001);
  assert.ok(near(soft, [0.2072, 0.7204, 0.9495]), "cubic-bezier(0.42, 0.06, 0.3, 1)");
  assert.ok(near(glide, [0.3884, 0.8191, 0.9652]), "cubic-bezier(0.3, 0, 0.15, 1)");
});

test("Something on its way is at first where it was, and at last where it belongs", () => {
  const from = { x: 10, y: 20, width: 100, height: 50 }, to = { x: 200, y: 0, width: 40, height: 80 };
  assert.deepEqual(midway(from, to, 0), from);
  assert.deepEqual(midway(from, to, 1), to);
  assert.deepEqual(midway(from, to, 0.5), { x: 105, y: 10, width: 70, height: 65 });
});

test("The night covers a wide box and a high one, from the top", () => {
  assert.deepEqual(nightOver({ x: 0, y: 40, width: 1440, height: 700 }), { x: 0, y: 40, width: 1440, height: 720 });
  assert.deepEqual(nightOver({ x: 0, y: 0, width: 390, height: 700 }), { x: -505, y: 0, width: 1400, height: 700 });
});

test("A ring passes everybody in the moment when it is as wide as they are far", () => {
  const { reach, passes } = waveOf({ from: 50, to: 900, begins: 950, lasts: 1650 });
  assert.equal(reach(0), 50);
  assert.equal(Math.round(reach(950 + 1650)), 900);
  for (const far of [50, 120, 400, 700, 900]) assert.ok(Math.abs(reach(passes(far)) - far) < 0.01);
  // Whoever is nearer is met before.
  assert.ok(passes(120) < passes(400) && passes(400) < passes(700));
});

test("A portrait opens from a point of light to its full size", () => {
  assert.equal(opened(0), 0.06);
  assert.equal(opened(1), 1);
  assert.ok(steps.every((time, index) => !index || opened(time) >= opened(steps[index - 1])));
});

test("Every star of the print goes to one face, and no face has two", () => {
  const faces: Spot[] = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }], stars: Spot[] = [{ x: 90, y: 5 }, { x: 95, y: -5 }, { x: 500, y: 0 }, { x: 1, y: 1 }];
  const guides = starsFor(faces, stars);
  assert.equal(guides.size, 3);
  assert.equal(guides.get(faces[1]), stars[0]);
  assert.equal(new Set(guides.values()).size, 3);
  assert.equal(starsFor([], stars).size, 0);
});

test("The camera begins at the print and ends in the middle of the water, and the shore leaves in time", () => {
  const water = { x: -140, y: 520, width: 1700, height: 1700 / 3 }, middle = { x: 720, y: 447 };
  for (const home of [undefined, { x: -200, y: 500, width: 1840, height: 1840 / 3 }]) {
    const camera = cameraOver({ water: home ? { x: 500, y: 300, width: 900, height: 300 } : water, edge: 0.181, home, grown: 1120, middle, leaves: 1300, above: 33 });
    const first = camera(0), later = camera(1300), from = home ? { x: 500, y: 300, height: 300 } : water;
    assert.deepEqual([first.scale, first.x, first.y].map((value) => Math.round(value * 1000) / 1000 + 0), [1, 0, 0]);
    assert.ok(Math.abs(later.y + (from.y + from.height * 0.181) * later.scale + 33) < 0.01, "the shore is just above the view");
    const last = camera(NEAR), before = camera(NEAR - 40);
    assert.ok(Math.abs(last.scale / before.scale - 1) < 0.001, "it comes to rest softly");
  }
  assert.ok(Math.abs(nearOf(0) - 1 / 2.9) < 0.001 && Math.abs(nearOf(NEAR) - 1) < 0.001);
  // The print and the page grow by the same measure, once the print has its size.
  const camera = cameraOver({ water, edge: 0.181, grown: 1120, middle, leaves: 1300, above: 33 });
  assert.ok(Math.abs(camera(3000).scale / camera(1500).scale - nearOf(3000) / nearOf(1500)) < 0.001);
});
