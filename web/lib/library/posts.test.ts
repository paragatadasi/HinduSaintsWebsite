import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary } from "./build";
import { readShelves } from "./files";
import { postAbout, postOf } from "./posts";

const { archive, editorial, art } = readShelves();
const [preview, live] = [buildLibrary(true), buildLibrary(false)];
const [post, reel, book] = ["https://www.instagram.com/p/One_-1/", "https://www.instagram.com/reel/Two2/", "https://example.org/a-book"].map((href) => ({ title: "A source", href }));

test("a text leads to the post it was made from, and to none if it rests on a book", () => {
  assert.equal(postOf({ source: reel, sources: [post] }), reel.href);
  assert.equal(postOf({ source: book, sources: [post] }), undefined);
  assert.equal(postOf({ source: { title: "A book" } }), undefined);
  assert.equal(postOf({}), undefined);
  assert.equal(preview.posts.get("/stories/the-feast-for-two-worlds"), undefined);
});

test("only an address of a post is one", () => {
  for (const href of ["https://www.instagram.com/hindu_saints/", "https://www.instagram.com/", "http://www.instagram.com/p/One/", "https://www.instagram.com.example.org/p/One/", "https://www.instagram.com/p/One/?igsh=somebody"]) assert.equal(postOf({ source: { title: "", href } }), undefined, href);
});

test("a place and a tradition lead to the first post they name", () => {
  assert.equal(postOf({ sources: [book, post, reel] }), post.href);
  assert.equal(postOf({ sources: [book] }), undefined);
});

test("a saint leads to the newest post about them", () => {
  const filed = (id: string, ...saints: string[]) => ({ id, href: `https://www.instagram.com/p/${id}/`, postedAt: "", caption: "", slides: [], saints });
  const posts = [filed("Newer", "one"), filed("Older", "one", "other")];
  assert.equal(postAbout("one", posts), posts[0].href);
  assert.equal(postAbout("other", posts, { source: reel, post: "source" }), posts[1].href);
  assert.equal(postAbout("nobody", posts, { source: reel }), undefined, "it only names them");
  assert.equal(postAbout("nobody", posts, { source: reel, post: "source" }), reel.href);
  assert.deepEqual(archive.posts.map(({ postedAt }) => postedAt), archive.posts.map(({ postedAt }) => postedAt).toSorted().toReversed(), "the archive has the newest first");
});

test("a post that only names a saint is not theirs", () => {
  const filed = new Set(archive.posts.flatMap(({ saints }) => saints)), notes = new Map(editorial.saints.map((note) => [note.slug, note]));
  for (const { slug, href } of preview.saints.values()) {
    if (href) assert.equal(Boolean(preview.posts.get(href)), filed.has(slug) || notes.get(slug)?.post === "source", slug);
  }
  for (const slug of ["vallabhacharya", "sri-sarada-devi", "swami-brahmananda"]) assert.equal(preview.posts.get(`/saints/${slug}`), undefined, slug);
});

test("whoever says that their source is their post names one, and only where the archive has none", () => {
  for (const { slug, post: own, ...note } of editorial.saints) {
    if (own) assert.ok(postOf(note) && !archive.posts.some(({ saints }) => saints.includes(slug)), slug);
  }
});

test("a page with a mistake in it is shown as it was drawn again, in its place in the post", () => {
  const again = Object.entries(art).filter(([src]) => src.startsWith("/art/posts/"));
  assert.ok(again.length > 0);
  for (const [src, { replaces }] of again) {
    const before = archive.posts.find(({ slides }) => slides.includes(replaces!));
    assert.ok(before, `${src} stands for a page of a post`);
    const after = live.archive.posts.find(({ id }) => id === before.id)!;
    assert.deepEqual([after.slides.indexOf(src), after.slides.length], [before.slides.indexOf(replaces!), before.slides.length], src);
  }
});

test("nobody made up an address: each stands in the content, and belongs to a page", () => {
  const written = JSON.stringify([archive.posts, editorial]);
  for (const library of [preview, live]) for (const [page, address] of library.posts) if (address) assert.ok(written.includes(`"${address}"`) && (library.lines.has(page) || page.startsWith("/saints/")), page);
  assert.ok([...live.lines.keys()].filter((page) => live.posts.get(page)).length > 250);
});
