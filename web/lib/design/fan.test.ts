import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ground } from "@/lib/library/schema";
import { seeded } from "./chance";
import { layOut, shuffled } from "./fan";

/** As in the archive: parchment is by far the most frequent colour. */
const GROUNDS: Ground[] = ["parchment", "oxblood", "parchment", "forest", "parchment", "oxblood", "night", "parchment", "teal", "oxblood"];
const everybody = Array.from({ length: 200 }, (_, number) => ({ slug: `saint-${number}`, ground: GROUNDS[(number * 7) % GROUNDS.length] }));
const greeting = [16, 1, 3, 4, 28, 13, 21].map((number) => everybody[number]);

test("what is strewn by chance lies in the same place every time", () => {
  const [one, other] = [seeded(), seeded()];
  for (let index = 0; index < 20; index += 1) assert.equal(one(), other());
});

test("those who greet lie around the front, and everybody is in the fan once", () => {
  const fan = layOut(greeting, everybody);
  assert.deepEqual([-3, -2, -1, 0, 1, 2, 3].map((place) => greeting.indexOf(fan.at(place)!)), [3, 4, 5, 0, 1, 2, 6]);
  assert.deepEqual(new Set(fan), new Set(everybody));
  assert.equal(fan.length, everybody.length);
});

test("everybody else lies there by chance, never beside a cover of the same colour, and those who greet stay in front", () => {
  const fan = layOut(greeting, everybody);
  const orders = Array.from({ length: 40 }, (_, seed) => shuffled(fan, seeded(seed + 1)));
  for (const order of orders) {
    assert.deepEqual([...order.slice(0, 4), ...order.slice(-3)], [...fan.slice(0, 4), ...fan.slice(-3)]);
    assert.deepEqual(new Set(order), new Set(fan));
    assert.equal(order.length, fan.length);
    order.slice(3, -2).forEach((card, place) => assert.notEqual(card.ground, order[place + 4].ground, `${place + 3}`));
  }
  // Seven to eleven cards on, where the sun looks first, hardly ever lies the same person.
  assert.ok(new Set(orders.flatMap((order) => order.slice(7, 12))).size > 80);
});

test("one colour alone, and a fan with nobody but those who greet, are laid out as well", () => {
  const same = Array.from({ length: 12 }, (_, number) => ({ slug: String(number), ground: "teal" as const }));
  assert.deepEqual(new Set(shuffled(same, seeded())), new Set(same));
  assert.deepEqual(shuffled(greeting), greeting);
});
