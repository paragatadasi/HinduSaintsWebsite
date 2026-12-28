import assert from "node:assert/strict";
import { test } from "node:test";
import { nearestTo, standOf, type Pinned } from "./reach";

const puri: Pinned = { slug: "puri", spot: { x: 540, y: 566 }, at: { x: 580, y: 660 } };
const cuttack: Pinned = { slug: "cuttack", spot: { x: 543, y: 545 }, at: { x: 640, y: 500 } };
const name = { width: 120, height: 48 };

test("whoever points between two places means the one whose dot or portraits are closer", () => {
  assert.equal(nearestTo({ x: 542, y: 560 }, [puri, cuttack])?.slug, "puri");
  assert.equal(nearestTo({ x: 630, y: 510 }, [puri, cuttack])?.slug, "cuttack");
});

test("a place that is already in front is let go a little later", () => {
  const between = { x: 541.5, y: 553 };
  assert.equal(nearestTo(between, [puri, cuttack])?.slug, "cuttack");
  assert.equal(nearestTo(between, [puri, cuttack], Infinity, "puri")?.slug, "puri");
});

test("far away from everything nobody is meant", () => {
  assert.equal(nearestTo({ x: 60, y: 60 }, [puri, cuttack], 156), undefined);
  assert.equal(nearestTo({ x: 0, y: 0 }, []), undefined);
});

test("a name stands below its portraits, and beside them when something is there already", () => {
  assert.ok(standOf(puri, [], name, { faces: 2, near: false }).y > puri.at.y);
  const beside = standOf(puri, [{ x: 580, y: 740 }], name, { faces: 2, near: false });
  assert.ok(beside.y === puri.at.y && beside.x > puri.at.x + 100);
});

test("a name never leaves the sheet", () => {
  const edge: Pinned = { slug: "edge", spot: { x: 20, y: 960 }, at: { x: -30, y: 970 } };
  const { x, y } = standOf(edge, [], { width: 300, height: 48 }, { faces: 1, near: false });
  assert.ok(x - 150 >= -54 && y + 24 <= 1004);
});

test("a finger does not cover the name", () => {
  const stand = standOf(puri, [], name, { faces: 1, near: true, finger: { x: 560, y: 640, unit: 3 } });
  assert.ok(stand.y + 24 <= 640 - 54 * 3 && stand.x === 580);
});
