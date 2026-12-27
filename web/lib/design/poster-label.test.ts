import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary } from "@/lib/library/build";
import { labelled } from "./poster-label";

const poster = (kind: "Story" | "Film" | "Journal" | "Collection", over: string) => ({ kind, over });
const labels = (...posters: Array<ReturnType<typeof poster>>) => labelled(posters).map(({ over }) => over);

test("among its own kind a poster says whom it is about, and among others what it is", () => {
  assert.deepEqual(labels(poster("Journal", "Dattatreya"), poster("Journal", "Vena Bai")), ["Dattatreya", "Vena Bai"]);
  assert.deepEqual(labels(poster("Story", "Karmabai"), poster("Film", "Akka Mahadevi")), ["Story", "Watch"]);
  assert.deepEqual(labels(poster("Collection", "Collection"), poster("Story", "Karmabai"), poster("Film", "Akka Mahadevi"), poster("Journal", "Vena Bai")), ["Collection", "Story", "Watch", "Essay"]);
});

test("the poster of every story and every essay says whom it is about", () => {
  const { stories, essays } = buildLibrary(true);
  for (const { slug, over } of [...stories.values(), ...essays.values()]) assert.ok(over && !["Story", "Essay", "Watch"].includes(over), slug);
});
