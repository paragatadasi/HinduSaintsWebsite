import assert from "node:assert/strict";
import { test } from "node:test";
import { areListed, sourcesOf, toName } from "./sources";

const picture = { src: "/art/a.webp", width: 10, height: 10, alt: "", kind: "painting" as const };

test("our own posts are not given as a source, and a work quoted in one keeps its name", () => {
  const href = "https://www.instagram.com/p/DVITvXzDZbA/";
  for (const title of ["Hindu Saints, 24 February 2026", "Sombari Baba, Hindu Saints", "Baba Lokenath Brahmachari, Hindu Saints on Instagram", "Our post on Sai Leela Amma"]) assert.equal(toName({ title, href }), undefined);
  assert.equal(toName({ title: "Hindu Saints, Meher Baba", href: "https://hindusaints.org/saints/sri-meher-baba" }), undefined);
  assert.deepEqual(toName({ title: "The Eternal Companion", href, note: "Quoted in Hindu Saints, 11 August 2026" }), { title: "The Eternal Companion", by: undefined, part: undefined });
  const book = { title: "Sri Sai Satcharita, chapter 4", href: "https://saibaba.org/", note: "Baba is first seen in Shirdi" };
  assert.equal(toName(book), book);
  assert.equal(toName(undefined), undefined);
});

test("whoever made the picture is named last, with a word that says so", () => {
  const book = { title: "Sri Sai Satcharita, chapter 4" }, drawn = { ...picture, credit: "Pencil drawing", origin: "https://example.org/" }, text = { saints: {} };
  assert.deepEqual(sourcesOf({ sources: [book], picture, text }), [book]);
  assert.deepEqual(sourcesOf({ sources: [book], picture: drawn, text }).at(-1), { part: "Picture", title: "Pencil drawing", href: "https://example.org/" });
  const saints = { baba: { name: "Baba", portrait: drawn }, shama: { name: "Shama", portrait: picture }, chandra: { name: "Chandra" } };
  assert.deepEqual(sourcesOf({ sources: [], picture, text: { saints } }), [{ part: "Portrait of Baba", title: "Pencil drawing", href: "https://example.org/" }]);
});

test("two sources are two lines, unless there is a lot to say about one of them", () => {
  const [one, two, three] = ["A", "B", "C"].map((title) => ({ title }));
  assert.equal(areListed([]), false);
  assert.equal(areListed([one, { ...two, note: "Slide 2" }]), false);
  assert.equal(areListed([one, { ...two, note: "What the book tells. ".repeat(20) }]), true);
  assert.equal(areListed([one, two, three]), true);
  assert.equal(areListed([one, two, ...["Picture", "Portrait of Baba", "Photograph in Sit with me"].map((part) => ({ ...three, part }))]), false);
});
