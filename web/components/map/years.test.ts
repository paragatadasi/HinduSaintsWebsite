import assert from "node:assert/strict";
import { test } from "node:test";
import { aliveIn, lifeOf, nameOfYear } from "./years";

const year = (value: number) => ({ text: String(value), year: value });

test("somebody is alive from the first year to the last", () => {
  const life = lifeOf({ born: year(1836), samadhi: year(1886) });
  assert.deepEqual([1835, 1836, 1872, 1886, 1887].map((when) => aliveIn(life, when)), [false, true, true, true, false]);
});

test("a single recorded year says nothing about any other", () => {
  for (const life of [lifeOf({ born: year(1275) }), lifeOf({ samadhi: year(1275) })]) {
    assert.deepEqual([1274, 1275, 1276].map((when) => aliveIn(life, when)), [false, true, false]);
  }
});

test("without a year nobody is alive in any", () => {
  assert.equal(aliveIn(lifeOf({}), 1900), false);
  assert.equal(aliveIn(lifeOf({ born: { text: "15th century" } }), 1450), false);
});

test("a year before the common era says so", () => {
  assert.deepEqual([-563, 1872].map(nameOfYear), ["563 BCE", "1872"]);
});
