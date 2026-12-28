/** What the tests of the sky share: the real library on both stages, and whether everybody in a sky has room. */
import assert from "node:assert/strict";
import { labelOf, lineWidth } from "@/lib/design/names";
import { buildLibrary } from "@/lib/library/build";
import { chartOf, LARGER, LINE, TO_NAME, type Arranged, type Place, type Shape } from "./arrange";
import { tiesOf } from "./network";

export const [live, preview] = [false, true].map((drafts) => {
  const { saints, relations, circles } = buildLibrary(drafts);
  const ties = tiesOf(relations);
  return { relations, circles, ties, chart: chartOf(ties), nameOf: (slug: string) => labelOf(saints.get(slug)!.shortName) };
});

export type Side = readonly [left: number, top: number, right: number, bottom: number];

/** The square around a face, with the sun or the second ring around it, and the box around its name. */
function boxesOf({ step, x, y, reach, name, above }: Place, { type }: Shape): Side[] {
  const face: Side = [x - reach, y - reach, x + reach, y + reach];
  if (!name) return [face];
  const em = type * (step ? 1 : LARGER);
  const [half, near, far] = [(Math.max(...name.map((line) => lineWidth(line, !step))) * em) / 2, reach + TO_NAME * em, reach + (TO_NAME + LINE * name.length) * em];
  return [face, above ? [x - half, y - far, x + half, y - near] : [x - half, y + near, x + half, y + far]];
}

export function assertRoom({ places, height }: Arranged, shape: Shape, scene: string) {
  const boxes = places.map((place) => boxesOf(place, shape));
  boxes.forEach((mine, index) => {
    mine.forEach(([left, top, right, bottom], isName) => {
      assert.ok(left >= 0 && top >= 0 && right <= 100 && bottom <= height, `${places[index].slug} stands outside around ${scene}`);
      boxes.slice(index + 1).forEach((theirs, next) => {
        const touches = theirs.some((other, isTheirs) => {
          // Two names beside each other read as two only with more room between them than the words of one name have.
          const room = isName && isTheirs ? 0.35 * shape.type : 0;
          return left < other[2] + room && other[0] < right + room && top < other[3] && other[1] < bottom;
        });
        assert.ok(!touches, `${places[index].slug} and ${places[index + 1 + next].slug} touch each other around ${scene}`);
      });
    });
  });
}
