import assert from "node:assert/strict";
import { test } from "node:test";
import { widthsOf } from "./widths";

test("a very fine screen gets a smaller file, all others the width they show", () => {
  assert.equal(widthsOf("20vw"), "(min-resolution: 2.5dppx) calc(20vw * 0.72), 20vw");
});

test("a very wide screen gets a larger file for what is measured in rem", () => {
  assert.equal(
    widthsOf("(width < 720px) 45vw, 20rem"),
    "(min-resolution: 2.5dppx) and (width < 720px) calc(45vw * 0.72), (min-resolution: 2.5dppx) calc(20rem * 0.72), (width >= 1800px) calc(20rem * 1.25), (width < 720px) 45vw, 20rem"
  );
});

test("every condition keeps its width", () => {
  assert.equal(
    widthsOf("(width < 720px) 100vw, 50vw"),
    "(min-resolution: 2.5dppx) and (width < 720px) calc(100vw * 0.72), (min-resolution: 2.5dppx) calc(50vw * 0.72), (width < 720px) 100vw, 50vw"
  );
});

test("a picture of which only a part shows is wider than that part", () => {
  assert.equal(widthsOf("(width < 720px) 100vw, 50vw", 2), "(min-resolution: 2.5dppx) and (width < 720px) calc(100vw * 1.44), (min-resolution: 2.5dppx) calc(50vw * 1.44), (width < 720px) calc(100vw * 2), calc(50vw * 2)");
});
