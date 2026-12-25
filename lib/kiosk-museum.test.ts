import assert from "node:assert/strict";
import test from "node:test";
import { isNameForVisitors, projectKioskMuseum, type MuseumPosition } from "./kiosk-museum";

const people = [
  { id: "a", slug: "saint-a", displayName: "Saint A", status: "published" },
  { id: "b", slug: "saint-b", displayName: "Saint  B ", status: "draft" },
  { id: "c", slug: "saint-c", displayName: "Saint C", status: "archived" },
  { id: "d", slug: "saint-d", displayName: "Saint D SAME? 7", status: "draft" }
];
const at = (saintId: string | null, code: string, more: Partial<MuseumPosition> = {}): MuseumPosition =>
  ({ saintId, current: { kind: "vitrine", code }, currentBasis: "confirmed", identityChanged: false, ...more });
const project = (positions: MuseumPosition[]) => projectKioskMuseum(positions, people, (content) => String(content.length)).vitrines;

test("links published saints and only names the others", () => {
  assert.deepEqual(project([at("b", "10"), at("a", "10"), at("a", "2")]), [
    { number: "2", saints: [{ id: "saint-a", name: "Saint A" }] },
    { number: "10", saints: [{ id: "saint-a", name: "Saint A" }, { name: "Saint B" }] }
  ]);
});

test("says the shelf of a published saint", () => {
  assert.deepEqual(project([at("a", "1", { current: { kind: "vitrine", code: "1", shelf: "b " } }), at("b", "1", { current: { kind: "vitrine", code: "1", shelf: "C" } })])[0].saints, [
    { id: "saint-a", name: "Saint A", shelf: "B" }, { name: "Saint B" }
  ]);
});

test("leaves out whatever nobody confirmed on the spot", () => {
  assert.deepEqual(project([
    at("a", "1", { currentBasis: "source" }), at("a", "1", { current: { kind: "table", code: "staging-area" } }), at("a", "1", { current: null }),
    at("a", "1", { componentPlacement: {} }), at("a", "1", { identityChanged: true }), at("a", "1", { duplicateOfSourceId: "x" }),
    at("c", "1"), at("d", "1"), at(null, "1"), at("gone", "1")
  ]), []);
});

test("gives nothing but names, page addresses and numbers", () => {
  const [vitrine] = project([{ ...at("b", "1"), note: "private" } as MuseumPosition]);
  assert.deepEqual(Object.keys(vitrine), ["number", "saints"]);
  assert.deepEqual(vitrine.saints, [{ name: "Saint B" }]);
});

test("keeps remarks and objects away from visitors", () => {
  for (const name of ["Unknown collection", "Saint (?)", "Holy place (Brick 100yrs old)"]) assert.equal(isNameForVisitors(name), false, name);
  for (const name of ["Sri Ganesh Baba (Mauni Baba)", "Zorawar Singh, Anandpur Sahib", "Sri Prasad Maharaj"]) assert.equal(isNameForVisitors(name), true, name);
});
