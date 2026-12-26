import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { along, ease, HOURS, mix, near, ORB_COLOURS, ring, SCENES, sceneAt, seeded, sink, SKY_COLOURS, SUN, tallPose } from "./landscape";

test("the sun passes through every point of its path and comes back to where it began", () => {
  for (const [hour, ...place] of SUN) assert.deepEqual(along(SUN, hour), place);
  assert.deepEqual(along(SUN, 0), along(SUN, 4));
  assert.deepEqual(along(SUN, 9), along(SUN, 4));
});

test("something eases both ways, and never past its ends", () => {
  assert.deepEqual([ease(0, 1, -1), ease(0, 1, 0.5), ease(0, 1, 2)], [0, 0.5, 1]);
  assert.deepEqual([ease(1, 0, 1), ease(1, 0, 0)], [0, 1]);
});

test("the day closes on itself, and the shortest way round it is taken", () => {
  assert.deepEqual([ring(4), ring(-1), ring(5.5)], [0, 3, 1.5]);
  assert.deepEqual([near(3, 0), near(0, 3), near(2, 1)], [-1, 1, 1]);
  for (const colours of [SKY_COLOURS, ORB_COLOURS]) assert.equal(mix(colours, 0), mix(colours, 4));
});

test("between two colours there is no grey", () => {
  const [, one, other] = mix(SKY_COLOURS, 2.75).match(/-?[\d.]+/g)!.map(Number);
  assert.ok(Math.hypot(one, other) > 0.03);
});

test("marks that are strewn by chance lie in the same place every time", () => {
  const [one, other] = [seeded(), seeded()];
  for (let index = 0; index < 20; index += 1) assert.equal(one(), other());
});

test("a scene stands at its own hour, with pictures that exist", () => {
  assert.deepEqual(HOURS, ["ashtavinayak", "lotus-pond", "twelve-forests", "constellation"]);
  assert.equal(sceneAt("twelve-forests").orb, "#ee6a2c");
  for (const { src } of Object.values(SCENES).flat()) assert.ok(existsSync(`public${src}`), src);
});

test("a tall drawing always reaches the top, and a wide window has land from side to side", () => {
  for (const [width, height] of [[390, 693], [360, 560], [680, 900]]) {
    for (const layer of Object.values(SCENES).flat().filter(({ only }) => only === "tall")) {
      const [left, bottom, wide] = tallPose(layer, { width, height });
      assert.ok(bottom + wide * layer.shape! >= height);
      assert.ok(left < width);
    }
  }
  assert.equal(sink({ hold: 0.2 }, 1000, 5), 0);
  assert.ok(sink({ hold: 0.2 }, 2400, 5) > 0);
});
