import assert from "node:assert/strict";
import { test } from "node:test";
import { byCentury, centuriesOf, ordinalOf } from "./centuries";

const year = (value: number) => ({ text: String(value), year: value });

test("a life stands in every century between its two dates", () => {
  assert.deepEqual(centuriesOf({ born: year(1838), samadhi: year(1918) }), [19, 20]);
  assert.deepEqual(centuriesOf({ born: year(1486), samadhi: year(1534) }), [15, 16]);
  assert.deepEqual(centuriesOf({ born: year(1801), samadhi: year(1900) }), [19]);
  assert.deepEqual(centuriesOf({ born: year(-563), samadhi: year(-483) }), [-6, -5]);
  assert.deepEqual(centuriesOf({ born: year(-20), samadhi: year(30) }), [-1, 1]);
});

test("a single date places a life in that century alone", () => {
  assert.deepEqual(centuriesOf({ samadhi: year(1918) }), [20]);
  assert.deepEqual(centuriesOf({ born: year(1480) }), [15]);
});

test("a century in words counts, and what names no time does not", () => {
  assert.deepEqual(centuriesOf({ born: { text: "15th Century" }, samadhi: { text: "15th Century" } }), [15]);
  assert.deepEqual(centuriesOf({ born: { text: "early 1600s" }, samadhi: year(1650) }), [17]);
  assert.deepEqual(centuriesOf({ born: { text: "Early 19th century" }, samadhi: year(1878) }), [19]);
  assert.deepEqual(centuriesOf({ born: { text: "on the day of the full moon" } }), []);
  assert.deepEqual(centuriesOf({}), []);
});

test("the oldest century comes first, and everybody without a date last", () => {
  const [ma, buddha, unknown, kabir] = [{ born: year(1896), samadhi: year(1982) }, { born: year(-563), samadhi: year(-483) }, {}, { born: year(1398) }];
  assert.deepEqual(byCentury([ma, buddha, unknown, kabir]), [
    { century: -6, saints: [buddha] },
    { century: -5, saints: [buddha] },
    { century: 14, saints: [kabir] },
    { century: 19, saints: [ma] },
    { century: 20, saints: [ma] },
    { saints: [unknown] }
  ]);
});

test("a century has the right ending", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 19, 21, -5].map((century) => Object.values(ordinalOf(century)).join("")), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "19th", "21st", "5th"]);
});
