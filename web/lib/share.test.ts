import assert from "node:assert/strict";
import { test } from "node:test";
import type { Picture } from "@/lib/library/schema";
import { BANNERS, shared, type Banner } from "./share";

const pictureOf = async (of?: Banner | Partial<Picture>) => {
  const [{ url, ...rest }] = (await shared(of as Banner | Picture | undefined))!.images as Array<{ url: string; width: number; height: number; alt: string }>;
  const asked = new URL(url, "https://example.org").searchParams;
  return { from: asked.get("url"), wide: Number(asked.get("w")), ...rest };
};

test("a link shows the picture of its page, small enough for a phone", async () => {
  assert.deepEqual(await pictureOf({ src: "/art/prints/vraj.webp", width: 1600, height: 1200, alt: "A peacock" }), { from: "/art/prints/vraj.webp", wide: 1080, width: 1080, height: 810, alt: "A peacock" });
});

test("a small picture says how small it is", async () => {
  const { wide, width, height } = await pictureOf({ src: "/media/portrait.jpg", width: 600, height: 900, alt: "" });
  assert.deepEqual([wide, width, height], [1080, 600, 900]);
});

test("the pages that lead on have a banner in the shape every chat takes, as sharp as it was drawn", async () => {
  for (const name of BANNERS) {
    const { from, wide, width, height, alt } = await pictureOf(name);
    assert.deepEqual([from, wide, width, height], [`/art/cards/${name}.webp`, 1200, 1200, 630]);
    assert.ok(alt, name);
  }
});

test("a page without a picture shows the banner of Home", async () => {
  assert.deepEqual(await pictureOf(), await pictureOf("home"));
});
