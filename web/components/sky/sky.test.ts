/** Reads the real content: the sky has to hold every life in the library, on a phone as well as on a laptop. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { labelOf, lineWidth } from "@/lib/design/names";
import { buildLibrary } from "@/lib/library/build";
import { readShelves } from "@/lib/library/files";
import type { Relation } from "@/lib/library/records";
import { arrange, chartOf, COMPACT, LARGER, LINE, nextIn, TO_NAME, WIDE, type Arranged, type Place, type Shape } from "./arrange";
import { among, heartOf, onward, stepsFrom, tiesOf, wayBetween } from "./network";
import { isShown, overview, WHOSE } from "./overview";
import { bondOf, bondWith, recordedAs } from "./words";

const [live, preview] = [false, true].map((drafts) => {
  const { saints, relations, circles } = buildLibrary(drafts);
  const ties = tiesOf(relations);
  return { relations, circles, ties, chart: chartOf(ties), nameOf: (slug: string) => labelOf(saints.get(slug)!.shortName) };
});

/** The sky around everybody, on a phone and on a laptop. Several tests look at it, so it is reckoned once. */
const skies = [live, preview].flatMap((stage) => [COMPACT, WIDE].flatMap((shape) => [...stage.ties.keys()].map((middle) => ({ middle, shape, ties: stage.ties, sky: arrange({ ...stage, middle }, shape) }))));

type Side = readonly [left: number, top: number, right: number, bottom: number];

/** The square around a face, with the sun or the second ring around it, and the box around its name. */
function boxesOf({ step, x, y, reach, name, above }: Place, { type }: Shape): Side[] {
  const face: Side = [x - reach, y - reach, x + reach, y + reach];
  if (!name) return [face];
  const em = type * (step ? 1 : LARGER);
  const [half, near, far] = [(Math.max(...name.map((line) => lineWidth(line, !step))) * em) / 2, reach + TO_NAME * em, reach + (TO_NAME + LINE * name.length) * em];
  return [face, above ? [x - half, y - far, x + half, y - near] : [x - half, y + near, x + half, y + far]];
}

/** Somebody with so many others around them, all with the same long name. */
function crowd(size: number) {
  const ties = tiesOf(Array.from({ length: size }, (_, index): Relation => ({ between: ["middle", `other-${index}`], kind: "meeting" })));
  return { middle: "middle", ties, chart: chartOf(ties), nameOf: () => "Swami Chidananda Saraswati" };
}

function assertRoom({ places, height }: Arranged, shape: Shape, scene: string) {
  const boxes = places.map((place) => boxesOf(place, shape));
  boxes.forEach((mine, index) => {
    for (const [left, top, right, bottom] of mine) {
      assert.ok(left >= 0 && top >= 0 && right <= 100 && bottom <= height, `${places[index].slug} stands outside around ${scene}`);
      boxes.slice(index + 1).forEach((theirs, next) => {
        const touches = theirs.some((other) => left < other[2] && other[0] < right && top < other[3] && other[1] < bottom);
        assert.ok(!touches, `${places[index].slug} and ${places[index + 1 + next].slug} touch each other around ${scene}`);
      });
    }
  });
}

test("around everybody there is room for all connections with their names", () => {
  for (const { middle, shape, ties, sky } of skies) {
    assert.equal(sky.places[0].slug, middle);
    assert.equal(sky.places.filter(({ name }) => name).length, ties.get(middle)!.size + 1, `somebody is missing around ${middle}`);
    assertRoom(sky, shape, middle);
  }
});

test("the stage grows with the people around somebody, so that everybody has room", () => {
  for (const shape of [COMPACT, WIDE]) {
    const heights = [3, 8, 16, 24, 32].map((size) => {
      const sky = arrange(crowd(size), shape);
      assert.equal(sky.places.length, size + 1);
      assertRoom(sky, shape, `${size} others`);
      return sky.height;
    });
    assert.deepEqual(heights.slice(0, 2), [shape.height, shape.height]);
    assert.ok(heights.at(-1)! > shape.height, heights.join(" "));
    assert.deepEqual(heights, heights.toSorted((one, other) => one - other));
  }
});

test("behind the people around somebody, some of those they lead on to can be seen", () => {
  for (const { middle, ties, sky } of skies) {
    const behind = [...stepsFrom(ties, middle).values()].filter((step) => step === 2).length;
    const seen = sky.places.filter(({ step }) => step === 2).length;
    assert.ok(seen >= Math.min(3, behind), `only ${seen} of ${behind} behind ${middle}`);
  }
});

test("a circle shows everybody who belongs to it, whoever of them is in the middle", () => {
  for (const circle of preview.circles) {
    const ties = tiesOf(among(preview.relations, circle.saints));
    for (const middle of circle.saints) {
      for (const shape of [COMPACT, WIDE]) {
        const sky = arrange({ ...preview, middle, ties, circle: circle.saints }, shape);
        assert.deepEqual(sky.places.filter(({ name }) => name).map(({ slug }) => slug).toSorted(), circle.saints.toSorted(), `${circle.title} around ${middle}`);
        assertRoom(sky, shape, `${middle} in ${circle.title}`);
      }
    }
  }
});

test("a circle opens around the saint who stands for it, or else around whoever has most connections in it", () => {
  const { circles, relations } = preview;
  for (const circle of circles.filter(isShown)) assert.equal(heartOf(circle, relations), circle.heart);
  assert.equal(heartOf(circles.find(({ slug }) => slug === "in-shirdi")!, relations), "sri-shirdi-sai-baba");
});

test("all lives are seen at once: every circle with a face and its title, and everybody else as a star", () => {
  const circles = preview.circles.filter(isShown);
  assert.ok(circles.length > 9);
  for (const shape of [COMPACT, WIDE]) {
    const { places, stars, height } = overview(circles, preview, shape);
    assert.deepEqual(places.map(({ circle }) => circle), circles.map(({ slug }) => slug));
    assert.deepEqual([...places.map(({ slug }) => slug), ...Object.keys(stars)].toSorted(), [...preview.ties.keys()].toSorted());

    assert.deepEqual(places.filter(({ sun }) => sun).map(({ circle }) => circle), circles.filter(({ major }) => major).map(({ slug }) => slug));

    const boxes = places.map(({ slug, x, y, reach, name }, index): Side[] => {
      const whose = shape === WIDE && preview.nameOf(slug) !== circles[index].title ? preview.nameOf(slug) : "";
      const half = (Math.max(...name!.map((line) => lineWidth(line, false)), lineWidth(whose, true) * WHOSE) * shape.type) / 2;
      const top = y + reach + TO_NAME * shape.type;
      return [[x - reach, y - reach, x + reach, y + reach], [x - half, top, x + half, top + LINE * (name!.length + (whose ? WHOSE : 0)) * shape.type]];
    });
    boxes.forEach((mine, index) => {
      for (const [left, top, right, bottom] of mine) {
        assert.ok(left >= 0 && top >= 0 && right <= 100 && bottom <= height, `${places[index].slug} stands outside`);
        boxes.slice(index + 1).forEach((theirs, next) => assert.ok(!theirs.some((other) => left < other[2] && other[0] < right && top < other[3] && other[1] < bottom), `${places[index].slug} and ${places[index + 1 + next].slug} touch each other`));
      }
    });
    for (const [slug, [x, y]] of Object.entries(stars)) {
      assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= height, `the star of ${slug} stands outside`);
      places.forEach((face, index) => {
        const [left, top, right, bottom] = boxes[index][1];
        assert.ok(Math.hypot(x - face.x, y - face.y) > face.reach && (x < left || x > right || y < top || y > bottom), `${face.slug} hides the star of ${slug}`);
      });
    }

    const reached = new Set([places[0].slug]);
    for (const slug of reached) for (const way of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) reached.add(nextIn(places, slug, [...way]) ?? slug);
    assert.equal(reached.size, places.length);
  }
});

test("everybody has one place around the same life, whichever way somebody came", () => {
  const { ties } = preview;
  for (const middle of ["sri-shirdi-sai-baba", "sri-meher-baba"]) {
    for (const before of ties.get(middle)!.keys()) assert.deepEqual(arrange({ ...preview, middle, before }, WIDE), arrange({ ...preview, middle }, WIDE));
  }
  // From far away, too, whoever was in the middle before stays in sight.
  const far = [...stepsFrom(ties, "sri-meher-baba")].filter(([, step]) => step === 3).map(([slug]) => slug);
  for (const before of far) assert.ok(arrange({ ...preview, middle: "sri-meher-baba", before }, COMPACT).places.some(({ slug }) => slug === before), before);
  // Where it is crowded, somebody may leave for them, but nobody stands anywhere else.
  const usual = arrange({ ...preview, middle: "sri-shirdi-sai-baba" }, COMPACT).places;
  for (const [before, step] of stepsFrom(ties, "sri-shirdi-sai-baba")) {
    if (step !== 2) continue;
    const { places } = arrange({ ...preview, middle: "sri-shirdi-sai-baba", before }, COMPACT);
    assert.ok(places.some(({ slug, name }) => slug === before && !name), before);
    for (const place of places) if (place.slug !== before) assert.ok(usual.some((other) => other.slug === place.slug && other.x === place.x && other.y === place.y), `${place.slug} moves for ${before}`);
  }
});

test("the arrow keys reach every face", () => {
  for (const { middle, sky: { places } } of skies) {
    const reached = new Set([middle]);
    for (const slug of reached) for (const way of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) reached.add(nextIn(places, slug, [...way]) ?? slug);
    assert.equal(reached.size, places.length, `around ${middle}`);
  }
});

test("the way between two lives goes from one to the next", () => {
  const { ties } = preview;
  const way = wayBetween(ties, "sri-shirdi-sai-baba", "sri-hazrat-babajan")!;
  assert.deepEqual(way, ["sri-shirdi-sai-baba", "sri-meher-baba", "sri-hazrat-babajan"]);
  assert.equal(wayBetween(tiesOf([{ between: ["one", "two"], kind: "meeting" }, { between: ["three", "four"], kind: "meeting" }]), "one", "four"), undefined);
  // Two ways lead to Godavari Mata, through Upasani Maharaj and through Meher Baba. Both ends tell the same.
  assert.deepEqual(wayBetween(ties, "sri-shirdi-sai-baba", "sri-godavari-mata"), wayBetween(ties, "sri-godavari-mata", "sri-shirdi-sai-baba")!.toReversed());
});

test("the faces beside the words lead on, and never back to whom somebody came from", () => {
  const { ties, circles } = preview;
  const next = onward(ties, "sri-meher-baba", "sri-shirdi-sai-baba");
  assert.deepEqual([...next, "sri-shirdi-sai-baba"].toSorted(), [...ties.get("sri-meher-baba")!.keys()].toSorted());
  const ways = next.map((slug) => ties.get(slug)!.size);
  assert.deepEqual(ways, ways.toSorted((one, other) => other - one));
  // Within a circle, those who belong to it come before everybody else.
  const masters = circles.find(({ slug }) => slug === "five-perfect-masters")!.saints;
  const isInside = onward(ties, "sri-meher-baba", undefined, masters).map((slug) => masters.includes(slug));
  assert.deepEqual(isInside, isInside.toSorted((one, other) => Number(other) - Number(one)));
});

test("words about a relation say what is recorded, and no more", () => {
  // The archive as if nobody had written about its relations.
  const { archive, art, editorial } = readShelves();
  const ties = tiesOf(buildLibrary(false, { archive, art, editorial: { ...editorial, relations: [] } }).relations);
  const relationOf = (one: string, other: string) => ties.get(one)!.get(other)!;
  const guru = relationOf("sri-meher-baba", "sri-hazrat-babajan");
  assert.equal(bondWith(guru, "sri-meher-baba", "Hazrat Babajan"), "Disciple of Hazrat Babajan");
  assert.equal(bondOf(guru, "sri-hazrat-babajan"), "Guru");
  assert.equal(recordedAs(guru, "sri-meher-baba"), "Named so in the archive.");
  const open = relationOf("sri-meher-baba", "sri-shirdi-sai-baba");
  assert.equal(bondWith(open, "sri-meher-baba", "Shirdi Sai Baba"), "A connection with Shirdi Sai Baba");
  assert.equal(recordedAs(open, "sri-meher-baba"), "Named in the archive.");
});
