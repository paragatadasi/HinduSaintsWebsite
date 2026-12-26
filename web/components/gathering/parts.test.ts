import assert from "node:assert/strict";
import { test } from "node:test";
import type { Gathering } from "@/lib/library/records";
import { partParamsOf, partsOf } from "./parts";

const empty: Gathering = { kind: "Place", slug: "pathri", href: "/map", name: "Pathri", saints: [], sources: [], moments: {}, others: [], told: { first: [], rest: [] } };
const some = [{}] as never[];

test("a part without content is not offered, and the first one is the page itself", () => {
  const parts = partsOf({ ...empty, saints: some, told: { first: some, rest: [] } });
  assert.deepEqual(parts.map(({ label, segment }) => [label, segment]), [["Saints", null], ["Stories", "stories"]]);
});

test("a text of our own leads, and the saints then have an address", () => {
  const parts = partsOf({ ...empty, kind: "Tradition", text: {} as never, saints: some, others: some });
  assert.deepEqual(parts.map(({ label, segment }) => [label, segment]), [["The tradition", null], ["Saints", "saints"], ["Places", "places"]]);
});

test("one tradition is not called traditions", () => {
  assert.equal(partsOf({ ...empty, saints: some, others: some })[1].label, "Tradition");
  assert.equal(partsOf({ ...empty, saints: some, others: [...some, ...some] })[1].label, "Traditions");
});

test("only parts with an address of their own are built, and never none at all", () => {
  assert.deepEqual(partParamsOf([{ ...empty, saints: some, others: some }, undefined]), [{ slug: "pathri", part: "traditions" }]);
  assert.equal(partParamsOf([empty]).length, 1);
});
