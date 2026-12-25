/** Reads the real content: the sky has to hold every life in the library, on a phone as well as on a laptop. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { lineWidth } from "@/lib/design/names";
import { buildLibrary } from "@/lib/library/build";
import { arrange, chartOf, COMPACT, LARGER, LINE, nextIn, TO_NAME, WIDE, type Place, type Shape } from "./arrange";
import { among, heartOf, stepsFrom, tiesOf, wayBetween } from "./network";
import { bondOf, bondWith, recordedAs } from "./words";

const [live, preview] = [false, true].map((drafts) => {
  const { saints, relations, circles } = buildLibrary(drafts);
  const ties = tiesOf(relations);
  return { relations, circles, ties, chart: chartOf(ties), nameOf: (slug: string) => saints.get(slug)!.shortName };
});

type Side = readonly [left: number, top: number, right: number, bottom: number];

/** The square around a face, and the box around its name. */
function boxesOf({ step, x, y, size, reach, name, above }: Place, { type }: Shape): Side[] {
  const face: Side = [x - size / 2, y - size / 2, x + size / 2, y + size / 2];
  if (!name) return [face];
  const em = type * (step ? 1 : LARGER);
  const [half, near, far] = [(Math.max(...name.map((line) => lineWidth(line, !step))) * em) / 2, reach + TO_NAME * em, reach + (TO_NAME + LINE * name.length) * em];
  return [face, above ? [x - half, y - far, x + half, y - near] : [x - half, y + near, x + half, y + far]];
}

function assertRoom(places: Place[], shape: Shape, scene: string) {
  const boxes = places.map((place) => boxesOf(place, shape));
  boxes.forEach((mine, index) => {
    for (const [left, top, right, bottom] of mine) {
      assert.ok(left >= 0 && top >= 0 && right <= 100 && bottom <= shape.height, `${places[index].slug} stands outside around ${scene}`);
      boxes.slice(index + 1).forEach((theirs, next) => {
        const touches = theirs.some((other) => left < other[2] && other[0] < right && top < other[3] && other[1] < bottom);
        assert.ok(!touches, `${places[index].slug} and ${places[index + 1 + next].slug} touch each other around ${scene}`);
      });
    }
  });
}

test("around everybody there is room for all connections with their names", () => {
  for (const { ties, chart, nameOf } of [live, preview]) {
    for (const shape of [COMPACT, WIDE]) {
      for (const middle of ties.keys()) {
        const places = arrange({ middle, ties, chart, nameOf }, shape);
        assert.equal(places[0].slug, middle);
        assert.equal(places.filter(({ name }) => name).length, Math.min(ties.get(middle)!.size + 1, shape.most), `somebody is missing around ${middle}`);
        assertRoom(places, shape, middle);
      }
    }
  }
});

test("behind the people around somebody, some of those they lead on to can be seen", () => {
  for (const { ties, chart, nameOf } of [live, preview]) {
    for (const shape of [COMPACT, WIDE]) {
      for (const middle of ties.keys()) {
        const behind = [...stepsFrom(ties, middle).values()].filter((step) => step === 2).length;
        const seen = arrange({ middle, ties, chart, nameOf }, shape).filter(({ step }) => step === 2).length;
        assert.ok(seen >= Math.min(3, behind), `only ${seen} of ${behind} behind ${middle}`);
      }
    }
  }
});

test("a circle shows everybody who belongs to it", () => {
  const hearts = preview.circles.map((circle) => {
    const middle = heartOf(circle, preview.relations);
    for (const shape of [COMPACT, WIDE]) {
      const places = arrange({ ...preview, middle, ties: tiesOf(among(preview.relations, circle.saints)), circle: circle.saints }, shape);
      assert.deepEqual(places.filter(({ name }) => name).map(({ slug }) => slug).toSorted(), circle.saints.toSorted());
      assertRoom(places, shape, circle.title);
    }
    return middle;
  });
  assert.deepEqual(hearts, ["sri-meher-baba", "dattatreya-girnar", "sri-shirdi-sai-baba", "sri-shirdi-sai-baba"]);
});

test("everybody has one place around the same life, whichever way somebody came", () => {
  const { ties } = preview;
  for (const middle of ["sri-shirdi-sai-baba", "sri-meher-baba"]) {
    for (const before of ties.get(middle)!.keys()) assert.deepEqual(arrange({ ...preview, middle, before }, WIDE), arrange({ ...preview, middle }, WIDE));
  }
  // From far away, too, whoever was in the middle before stays in sight.
  const far = [...stepsFrom(ties, "sri-meher-baba")].filter(([, step]) => step === 3).map(([slug]) => slug);
  for (const before of far) assert.ok(arrange({ ...preview, middle: "sri-meher-baba", before }, COMPACT).some(({ slug }) => slug === before), before);
  // Where it is crowded, somebody may leave for them, but nobody stands anywhere else.
  const usual = arrange({ ...preview, middle: "sri-shirdi-sai-baba" }, COMPACT);
  for (const [before, step] of stepsFrom(ties, "sri-shirdi-sai-baba")) {
    if (step !== 2) continue;
    const places = arrange({ ...preview, middle: "sri-shirdi-sai-baba", before }, COMPACT);
    assert.ok(places.some(({ slug, name }) => slug === before && !name), before);
    for (const place of places) if (place.slug !== before) assert.ok(usual.some((other) => other.slug === place.slug && other.x === place.x && other.y === place.y), `${place.slug} moves for ${before}`);
  }
});

test("the arrow keys reach every face", () => {
  for (const shape of [COMPACT, WIDE]) {
    for (const middle of preview.ties.keys()) {
      const places = arrange({ ...preview, middle }, shape);
      const reached = new Set([middle]);
      for (const slug of reached) for (const way of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) reached.add(nextIn(places, slug, [...way]) ?? slug);
      assert.equal(reached.size, places.length, `around ${middle}`);
    }
  }
});

test("the way between two lives goes from one to the next", () => {
  const { ties } = preview;
  const way = wayBetween(ties, "sri-shirdi-sai-baba", "sri-hazrat-babajan")!;
  assert.deepEqual(way, ["sri-shirdi-sai-baba", "sri-meher-baba", "sri-hazrat-babajan"]);
  assert.equal(wayBetween(ties, "sri-shirdi-sai-baba", "sri-ramana-maharishi"), undefined);
  // Two ways lead to Godavari Mata, through Upasani Maharaj and through Meher Baba. Both ends tell the same.
  assert.deepEqual(wayBetween(ties, "sri-shirdi-sai-baba", "sri-godavari-mata"), wayBetween(ties, "sri-godavari-mata", "sri-shirdi-sai-baba")!.toReversed());
});

test("words about a relation say what is recorded, and no more", () => {
  const relationOf = (one: string, other: string) => live.ties.get(one)!.get(other)!;
  const guru = relationOf("sri-meher-baba", "sri-hazrat-babajan");
  assert.equal(bondWith(guru, "sri-meher-baba", "Hazrat Babajan"), "Disciple of Hazrat Babajan");
  assert.equal(bondOf(guru, "sri-hazrat-babajan"), "Guru");
  assert.equal(recordedAs(guru, "sri-meher-baba"), "Named so in the archive.");
  const open = relationOf("sri-meher-baba", "sri-shirdi-sai-baba");
  assert.equal(bondWith(open, "sri-meher-baba", "Shirdi Sai Baba"), "A connection with Shirdi Sai Baba");
  assert.equal(recordedAs(open, "sri-meher-baba"), "Named in the archive.");
});
