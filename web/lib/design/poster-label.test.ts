import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary } from "@/lib/library/build";
import { inOrder, kindsOf, labelled } from "./poster-label";

const poster = (kind: "Story" | "Film" | "Journal" | "Collection", over: string) => ({ kind, over });
const labels = (...posters: Array<ReturnType<typeof poster>>) => labelled(posters).map(({ over }) => over);

test("among its own kind a poster says whom it is about, and among others what it is", () => {
  assert.deepEqual(labels(poster("Journal", "Dattatreya"), poster("Journal", "Venabai")), ["Dattatreya", "Venabai"]);
  assert.deepEqual(labels(poster("Story", "Karmabai"), poster("Film", "Akka Mahadevi")), ["Story", "Watch"]);
  assert.deepEqual(labels(poster("Collection", "Collection"), poster("Story", "Karmabai"), poster("Film", "Akka Mahadevi"), poster("Journal", "Venabai")), ["Collection", "Story", "Watch", "Essay"]);
});

test("a row of posters is called what stands in it", () => {
  const called = (...kinds: Array<ReturnType<typeof poster>["kind"]>) => kindsOf(kinds.map((kind) => ({ kind })));
  assert.deepEqual([called("Journal", "Journal"), called("Film"), called("Film", "Story")], ["Essays", "Stories", "Stories"]);
  assert.deepEqual([called("Journal", "Collection"), called("Story", "Journal")], ["Collections & essays", "Stories & essays"]);
  assert.equal(called("Journal", "Film", "Collection", "Story"), "Collections, stories & essays");
});

test("a collection that goes step by step stands in that order, and every poster names its step", () => {
  const told = (slug: string, kind: "Story" | "Film" | "Journal") => ({ slug, ...poster(kind, slug) });
  const posters = inOrder({
    essays: [told("nine-nights", "Journal"), told("sugar", "Journal")], stories: [told("eagle", "Film"), told("mango", "Story")],
    steps: [{ name: "Day 1", of: ["mango", "eagle"] }, { name: "Day 3", of: ["sugar", "waits-as-a-draft"] }]
  });
  assert.deepEqual(posters.map(({ slug }) => slug), ["nine-nights", "mango", "eagle", "sugar"]);
  assert.deepEqual(labelled(posters).map(({ over }) => over), ["Essay", "Day 1 • Story", "Day 1 • Watch", "Day 3 • Essay"]);
  // Its name stays with it, even if everything in it is of one kind.
  assert.deepEqual(labelled(posters.filter(({ kind }) => kind === "Film")).map(({ over }) => over), ["Day 1 • Watch"]);
});

test("the poster of every story and every essay says whom it is about", () => {
  const { stories, essays } = buildLibrary(true);
  for (const { slug, over } of [...stories.values(), ...essays.values()]) assert.ok(over && !["Story", "Essay", "Watch"].includes(over), slug);
});
