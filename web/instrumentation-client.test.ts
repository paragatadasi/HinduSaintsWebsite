import assert from "node:assert/strict";
import { test } from "node:test";

const NAMES = ["toSorted", "toReversed", "toSpliced", "with"] as const;

test("an old browser gets the functions it lacks, and they do what they do elsewhere", async () => {
  const list = [3, 1, 2], own = NAMES.map((name) => Object.getOwnPropertyDescriptor(Array.prototype, name)!);
  const say = () => [list.toSorted(), list.toSorted((one, other) => other - one), list.toReversed(), list.toSpliced(1, 1, 7, 8), list.toSpliced(-1, 1), list.with(0, 9), list.with(-1, 9)];
  const known = say();
  for (const name of NAMES) delete (Array.prototype as unknown as Record<string, unknown>)[name];
  try {
    assert.throws(say, TypeError);
    await import("./instrumentation-client");
    assert.deepEqual(say(), known);
    assert.deepEqual(list, [3, 1, 2]);
    // Nobody who goes through a list by its names meets them.
    assert.deepEqual(Object.keys(Array.prototype), []);
  } finally {
    NAMES.forEach((name, index) => Object.defineProperty(Array.prototype, name, own[index]));
  }
});
