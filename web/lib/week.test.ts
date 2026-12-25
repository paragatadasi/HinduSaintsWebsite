import assert from "node:assert/strict";
import test from "node:test";
import { arrangeWeek } from "./week";

const WEEK = `Seven days with the Name.

## In its shelter

A few words before.

### The Name

It holds everything.

### Omkarnath

![Omkarnath](saint:omkarnath)

He went and gave it.

He never rested.

## Told elsewhere

### Setting out

He left without money.
`;

test("a week has an introduction, parts and readings", () => {
  const { introduction, parts } = arrangeWeek(WEEK, []);
  assert.equal(introduction, "Seven days with the Name.");
  assert.deepEqual(parts.map(({ id, title, markdown, readings }) => [id, title, markdown, readings.map((reading) => reading.title)]), [
    ["in-its-shelter", "In its shelter", "A few words before.", ["The Name", "Omkarnath"]],
    ["told-elsewhere", "Told elsewhere", "", ["Setting out"]]
  ]);
});

test("what a story of the week tells in full stands there alone", () => {
  const { parts } = arrangeWeek(WEEK, ["*Jai Guru*\n\nHe went and gave it.\n\nHe never rested.", "## Setting out\n\nHe left **without money**. He sang."]);
  assert.deepEqual(parts.map(({ title, readings }) => [title, readings.map((reading) => reading.title)]), [["In its shelter", ["The Name"]]]);
});

test("a reading with one new sentence stays whole", () => {
  const { parts } = arrangeWeek(WEEK, ["He went and gave it."]);
  assert.equal(parts[0].readings.length, 2);
  assert.match(parts[0].readings[1].markdown, /He went and gave it\.\n\nHe never rested\./);
});

test("a week can begin with its first part", () => {
  const { introduction, parts } = arrangeWeek("## What is service?\n\nHe asked.", []);
  assert.equal(introduction, "");
  assert.equal(parts[0].title, "What is service?");
});
