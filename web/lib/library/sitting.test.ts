import assert from "node:assert/strict";
import { test } from "node:test";
import { placeOf } from "@/lib/design/sitting";
import { buildLibrary, gatheringOf, profileOf } from "./build";
import type { Doors } from "./records";
import type { Picture, Words } from "./schema";
import { isLarge, sittingOf } from "./sitting";

const [preview, live] = [buildLibrary(true), buildLibrary(false)];
const roomsIn = (doors?: Doors) => (doors ? [doors.first, ...doors.others] : []).map(({ href }) => href).filter((href) => href.startsWith("/sit/"));

test("sitting with somebody takes a large photograph, and words with a source that can be opened", () => {
  const large = { width: 900, height: 1200 } as Picture;
  const [sourced, named, silent] = [{ text: "One", source: { title: "A book", href: "https://example.org" } }, { text: "Two", source: { title: "A book" } }, { text: "Three" }] as Words[];
  assert.deepEqual(sittingOf(large, [silent, named, sourced])!.words, [sourced]);
  assert.equal(sittingOf(large, [silent, named]), undefined);
  assert.equal(sittingOf(large), undefined);
  assert.equal(sittingOf({ ...large, width: 599 }, [sourced]), undefined);
  assert.equal(sittingOf(undefined, [sourced]), undefined);
});

test("at least twenty people can be sat with, and among them everybody with a painted place", () => {
  assert.ok(preview.sittings.size >= 20, `there are only ${preview.sittings.size}`);
  assert.deepEqual([...preview.saints.keys()].filter((slug) => placeOf(slug) && !preview.sittings.has(slug)), []);
  assert.equal([...preview.sittings.keys()].filter(placeOf).length, 10);
  for (const [slug, { photograph, words }] of preview.sittings) {
    assert.ok(isLarge(photograph) && ["photograph", "portrait"].includes(photograph.kind), slug);
    assert.ok(words.every(({ source: { href } }) => !/instagram\.com|hindusaints\.org/.test(href!)), slug);
  }
});

test("on the live site nobody meets words that wait for an editor", () => {
  assert.ok(live.sittings.size <= preview.sittings.size);
  assert.ok([...live.sittings.values()].flatMap(({ words }) => words).every(({ status }) => status !== "draft"));
});

test("every page gives the same answer: whoever cannot be sat with has no page, no link and no door", () => {
  for (const library of [preview, live]) {
    for (const { slug, sit } of library.saints.values()) {
      const profile = profileOf(library, slug);
      // The page /sit/<slug> is there exactly where the profile has a sitting (app/sit/[slug]/page.tsx).
      assert.equal(Boolean(profile?.sitting), Boolean(sit), slug);
      assert.deepEqual(roomsIn(profile?.doors), sit ? [sit] : [], slug);
    }
    const open = new Set([...library.saints.values()].flatMap(({ sit }) => sit ?? []));
    for (const kind of ["places", "traditions"] as const) {
      for (const slug of library[kind].keys()) assert.ok(roomsIn(gatheringOf(library, kind, slug)?.doors).every((href) => open.has(href as never)), `${kind} ${slug}`);
    }
  }
});
