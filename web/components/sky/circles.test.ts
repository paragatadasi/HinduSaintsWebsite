/** Arranges every circle around each of its members, which takes a while. In a file of its own it runs beside the other tests. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, COMPACT, WIDE } from "./arrange";
import { among, tiesOf } from "./network";
import { assertRoom, preview } from "./testing";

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
