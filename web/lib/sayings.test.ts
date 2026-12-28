import assert from "node:assert/strict";
import { test } from "node:test";
import { spread } from "./sayings";

const one = { text: "Be kind." }, two = { text: "Be quiet." };
const first = "He was born.\n\n", quoted = "> “Sing.”\n> \n> — His mother\n\n", a = "## A\n\nHe sang.\n\n", b = "## B\n\nHe left.";

test("words of a saint stand before the first chapter, and evenly between the others", () => {
  assert.deepEqual(spread(first + a + b, []), [first + a + b]);
  assert.deepEqual(spread(first + a + b, [one]), [first, one, a + b]);
  assert.deepEqual(spread(first + a + b, [one, two]), [first, one, a + b, two]);
});

test("right after a quotation they wait for the end of the next chapter", () => {
  assert.deepEqual(spread(quoted + a + b, [one]), [quoted + a, one, b]);
  assert.deepEqual(spread(quoted + a + b, [one, two]), [quoted + a, one, b, two]);
  assert.deepEqual(spread(first + a + quoted + b, [one]), [first, one, a + quoted + b]);
});

test("they stay where the text closes in a quotation everywhere", () => {
  assert.deepEqual(spread(first + quoted, [one, two]), [first + quoted, one, two]);
  assert.deepEqual(spread(quoted + a + quoted, [one]), [quoted, one, a + quoted]);
});
