/** Arranges every circle around each of its members, which takes a while. In a file of its own it runs beside the other tests. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, COMPACT, nextIn, WIDE, type Place } from "./arrange";
import { stepsFrom, wayBetween } from "./network";
import { assertRoom, preview } from "./testing";

const { circles, relations, ties } = preview;

for (const { slug, saints } of circles) {
  test(`${slug} shows everybody who belongs to it by name, and whoever they are connected with at the edge`, () => {
    const others = relations.flatMap(({ between }) => (between.some((one) => saints.includes(one)) ? between.filter((one) => !saints.includes(one)) : []));
    for (const middle of saints) {
      for (const shape of [COMPACT, WIDE]) {
        const sky = arrange({ ...preview, middle, circle: saints }, shape);
        const [waiting, inside] = [true, false].map((isOutside) => sky.places.filter(({ outside }) => Boolean(outside) === isOutside));
        assert.deepEqual(inside.map((place) => place.slug).toSorted(), saints.toSorted(), `around ${middle}`);
        assert.ok(inside.every(({ name }) => name) && !waiting.some(({ name }) => name), `around ${middle}`);
        assert.deepEqual(waiting.map((place) => place.slug).toSorted(), [...new Set(others)].toSorted(), `around ${middle}`);
        assertRoom(sky, shape, `${middle} in ${slug}`);

        const toEdge = (places: Place[]) => places.reduce((sum, { x, y }) => sum + Math.min(x, 100 - x, y, sky.height - y), 0) / places.length;
        assert.ok(toEdge(waiting) < 0.75 * toEdge(inside), `they do not wait at the edge around ${middle}: ${toEdge(waiting)} and ${toEdge(inside)}`);
        for (const [index, one] of waiting.entries()) {
          // A finger has to find each of them.
          for (const other of waiting.slice(index + 1)) assert.ok(Math.hypot(one.x - other.x, one.y - other.y) >= shape.touch, `${one.slug} and ${other.slug} are too close around ${middle}`);
        }

        const reached = new Set([middle]);
        for (const from of reached) for (const way of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) reached.add(nextIn(sky.places, from, [...way]) ?? from);
        assert.equal(reached.size, sky.places.length, `the arrow keys miss somebody around ${middle}`);
      }
    }
  });
}

test("the way between two lives of a circle stays in sight, also where it leads around the circle", () => {
  const { saints } = circles.find(({ slug }) => slug === "poets-of-bhakti")!;
  const pairs = saints.flatMap((middle) => saints.filter((before) => stepsFrom(ties, middle).get(before)! > 5).map((before) => [before, middle]));
  const around = pairs.filter(([before, middle]) => wayBetween(ties, before, middle)!.some((slug) => !saints.includes(slug)));
  assert.ok(around.length > 0);
  for (const [before, middle] of around.slice(0, 6)) {
    const { places } = arrange({ ...preview, middle, before, circle: saints }, COMPACT);
    for (const slug of wayBetween(ties, before, middle)!) assert.ok(places.some((place) => place.slug === slug), `${slug} is missing between ${before} and ${middle}`);
  }
});
