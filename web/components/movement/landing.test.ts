import assert from "node:assert/strict";
import { test } from "node:test";
import { landing } from "./landing";

test("a deck that was pulled far enough turns, and one that was only touched stays", () => {
  assert.equal(landing(0.1), 0);
  assert.equal(landing(0.2), 1);
  assert.equal(landing(-0.2), -1);
  assert.equal(landing(1.9), 2);
});

test("a quick flick turns it, however short it was", () => {
  assert.equal(landing(0.08, 2, 0.16), 1);
  assert.equal(landing(-0.08, -2, 0.16), -1);
});

test("a throw goes past several cards", () => assert.equal(landing(0.5, 9, 0.28), 3));

test("whoever pulls back before letting go stays where they are", () => {
  assert.equal(landing(0.6, -3, 0.16), 0);
  assert.equal(landing(-0.6, 3, 0.16), 0);
});
