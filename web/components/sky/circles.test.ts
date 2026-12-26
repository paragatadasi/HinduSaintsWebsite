/** Arranges every circle around each of its members, which takes a while. In a file of its own it runs beside the other tests. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, COMPACT, WIDE } from "./arrange";
import { among, tiesOf } from "./network";
import { assertRoom, preview } from "./testing";

for (const { slug, saints } of preview.circles) {
  test(`${slug} shows everybody who belongs to it, whoever of them is in the middle`, () => {
    const ties = tiesOf(among(preview.relations, saints));
    for (const middle of saints) {
      for (const shape of [COMPACT, WIDE]) {
        const sky = arrange({ ...preview, middle, ties, circle: saints }, shape);
        assert.deepEqual(sky.places.filter(({ name }) => name).map((place) => place.slug).toSorted(), saints.toSorted(), `around ${middle}`);
        assertRoom(sky, shape, `${middle} in ${slug}`);
      }
    }
  });
}
