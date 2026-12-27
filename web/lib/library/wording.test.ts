import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary, profileOf } from "./build";
import { readShelves } from "./files";
import { ArchiveSaint, type Wording } from "./schema";
import { fits, reworded } from "./wording";

const saint = ArchiveSaint.parse({ slug: "nobody", name: "Nobody", sortName: "Nobody", summary: "She was his wife (check back tomorrow). She sang.", life: "## At home\n\nShe was also kind. She was also old." });
const change: Wording = { saint: "nobody", in: "summary", from: " (check back tomorrow)", to: "", why: "It pointed to the next post." };

test("words that leaned on a post give way, and nothing else changes", () => {
  const [told, other] = reworded([saint, { ...saint, slug: "somebody" }], [change, { ...change, in: "life", from: "also kind", to: "kind, $& kind" }]);
  assert.equal(told.summary, "She was his wife. She sang.");
  assert.equal(told.life, "## At home\n\nShe was kind, $& kind. She was also old.");
  assert.deepEqual(other, { ...saint, slug: "somebody" });
});

test("a text that says something else by now, or says it twice, stays as it is", () => {
  const old = { ...change, from: " (come back tomorrow)" }, twice: Wording = { ...change, in: "life", from: "She was also" };
  assert.deepEqual([change, old, twice].map((one) => fits(saint, one)), [true, false, false]);
  assert.deepEqual(reworded([saint], [old, twice]), [saint]);
  assert.equal(fits({ slug: "nobody", name: "Nobody", sortName: "Nobody" }, change), false);
});

test("a name the team spells differently changes wherever it stands", () => {
  const spelling: Wording = { saint: "nobody", in: "everywhere", from: "Vena Bai", to: "Venabai", why: "The team writes it as one word." };
  const [told] = reworded([{ ...saint, name: "Sri Vena Bai Swami", sortName: "Vena Bai Swami", summary: undefined, life: "Vena Bai sang. Nobody sang like Vena Bai." }], [spelling]);
  assert.deepEqual([told.name, told.sortName, told.summary, told.life], ["Sri Venabai Swami", "Venabai Swami", undefined, "Venabai sang. Nobody sang like Venabai."]);
  assert.equal(fits(told, spelling), false);
});

test("a profile shows the new words", () => {
  const { archive, art, editorial } = readShelves();
  const wording: Wording[] = [change, { ...change, in: "life", from: "also old", to: "old" }];
  const { lead, life } = profileOf(buildLibrary(false, { archive: { ...archive, saints: [...archive.saints, saint] }, art, editorial, wording }), "nobody")!;
  assert.equal(lead, "She was his wife. She sang.");
  assert.match(life!.markdown, /She was old\./);
});
