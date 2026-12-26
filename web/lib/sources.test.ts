import assert from "node:assert/strict";
import { test } from "node:test";
import { areListed, sourcesOf } from "./sources";

const picture = { src: "/art/a.webp", width: 10, height: 10, alt: "", kind: "painting" as const };

test("whoever made the picture is named last, with a word that says so", () => {
  const post = { title: "Hindu Saints, 24 February 2026" };
  assert.deepEqual(sourcesOf({ sources: [post], picture }), [post]);
  assert.deepEqual(sourcesOf({ sources: [post], picture: { ...picture, credit: "Pencil drawing", origin: "https://example.org/" } }).at(-1), { part: "Picture", title: "Pencil drawing", href: "https://example.org/" });
});

test("two sources are two lines, unless there is a lot to say about one of them", () => {
  const [one, two, three] = ["A", "B", "C"].map((title) => ({ title }));
  assert.equal(areListed([]), false);
  assert.equal(areListed([one, { ...two, note: "Slide 2" }]), false);
  assert.equal(areListed([one, { ...two, note: "What the book tells. ".repeat(20) }]), true);
  assert.equal(areListed([one, two, three]), true);
});
