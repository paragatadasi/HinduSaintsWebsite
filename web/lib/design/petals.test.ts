import assert from "node:assert/strict";
import { test } from "node:test";
import { flowersFor } from "./pond";
import { FULL, petalsFor, through, type Lotus } from "./petals";

const near = (one: number, other: number, by = 0.01) => assert.ok(Math.abs(one - other) <= by, `${one} is not ${other}`);
const scene = { width: 1440, height: 820, blossom: { x: 1190, y: 620, unit: 0.41, leans: 0 }, middle: { x: 720, y: 447 }, settles: 1560, measure: 656, near: (time: number) => 2.9 ** (Math.min(1, time / 4100) - 1) };
/** The lotuses of a pond with so many saints, as wide as on a laptop. */
const lotuses = (count: number): Lotus[] => flowersFor(Array.from({ length: count }, (_, index) => ({ index })))[0].map(({ wide: [x, y], hue }) => ({ x: 173 + 10.9 * x, y: 190 + 4.7 * y, wide: 110, pale: hue === "white" }));

test("Everybody gets one petal, however many they are", () => {
  for (const count of [1, 3, 7, 12, 16, 44]) {
    const all = lotuses(count), petals = petalsFor(all, scene);
    assert.equal(petals.length, all.length);
    assert.equal(new Set(petals.map(({ of }) => of)).size, all.length);
  }
});

test("At first the petals are the painted blossom, and at last they stand upright on the water", () => {
  for (const { of, painted, at, lands } of petalsFor(lotuses(16), scene)) {
    if (painted === 0) {
      near(at(0).x, 1190 + (372.5 - 500) * 0.41);
      near(at(0).y, 620 + (471.5 - 440) * 0.41);
      near(at(0).leans, -76.1);
    }
    const last = at(lands), much = scene.near(lands);
    near(last.x, 720 + (of.x - 720) * much);
    near(last.y, 447 + (of.y - 447) * much);
    near(Math.abs(Math.sin((last.leans * Math.PI) / 360)), 0, 0.0001);
    // Where the camera stands still, it is in its own place.
    near(at(4100).x, of.x);
    near(at(4100).y, of.y);
  }
});

test("Nothing jumps and nothing stops on the way", () => {
  for (const { at, lands } of petalsFor(lotuses(16), scene)) for (const measure of ["x", "y", "leans", "long"] as const) {
    const speeds = Array.from({ length: Math.floor((lands - 100) / 10) }, (_, step) => at((step + 1) * 10)[measure] - at(step * 10)[measure]);
    // From one hundredth of a second to the next the speed hardly changes, also where the two halves meet.
    speeds.forEach((speed, step) => step && assert.ok(Math.abs(speed - speeds[step - 1]) < 1.2, `${measure} at ${step * 10}: ${speeds[step - 1]} → ${speed}`));
  }
  const turning = petalsFor(lotuses(16), scene).map(({ at }) => at(FULL + 50).leans - at(FULL - 50).leans);
  assert.ok(turning.every((much) => much > 3), "the full flower goes on turning");
});

test("A way leads through its third place, with one speed on both sides", () => {
  const way = through([0, 0, 0], 1, 10, 2, [4, 1, 0]), speed = (at: number) => (way(at + 0.001) - way(at - 0.001)) / 0.002;
  near(way(0), 0);
  near(way(1), 10);
  near(way(3), 4);
  near(speed(0.999), speed(1.001), 0.05);
  near(speed(2.999), 1, 0.05);
});
