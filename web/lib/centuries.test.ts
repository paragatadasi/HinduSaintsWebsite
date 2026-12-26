import assert from "node:assert/strict";
import { test } from "node:test";
import { byCentury, centuryOf, ordinalOf } from "./centuries";

const year = (value: number) => ({ text: String(value), year: value });

test("a year belongs to the century it ends", () => {
  assert.deepEqual([1801, 1900, 1901, 2000, 2001, 1, -1, -483, -563].map((value) => centuryOf(year(value))), [19, 19, 20, 20, 21, 1, -1, -5, -6]);
});

test("an approximate year and a century in words count, and what names no time does not", () => {
  assert.equal(centuryOf({ text: "c. 1547", year: 1547, uncertain: true }), 16);
  assert.equal(centuryOf({ text: "15th Century" }), 15);
  assert.equal(centuryOf({ text: "Early 19th century" }), 19);
  assert.equal(centuryOf({ text: "early 1600s" }), 17);
  assert.equal(centuryOf({ text: "on the day of the full moon" }), undefined);
  assert.equal(centuryOf(), undefined);
});

test("everybody stands once, where their samadhi is, and the undated stand last", () => {
  const ma = { born: year(1896), samadhi: year(1982) };
  const buddha = { born: year(-563), samadhi: year(-483) };
  const sai = { born: year(1838), samadhi: year(1918) };
  const kanhopatra = { born: { text: "15th Century" }, samadhi: { text: "15th Century" } };
  const unknown = {};
  const andal = { born: { text: "9th century" } };
  const kabir = { born: year(1398) };
  assert.deepEqual(byCentury([ma, unknown, kabir, sai, andal, buddha, kanhopatra]), [
    { century: -5, saints: [buddha] },
    { century: 15, saints: [kanhopatra] },
    { century: 20, saints: [sai, ma] },
    { century: undefined, saints: [andal, kabir, unknown] }
  ]);
});

test("a century has the right ending", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 19, 21, -5].map((century) => Object.values(ordinalOf(century)).join("")), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "19th", "21st", "5th"]);
});
