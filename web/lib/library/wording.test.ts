import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLibrary, profileOf } from "./build";
import { readShelves } from "./files";
import { ArchiveSaint, type Wording } from "./schema";
import { fits, fitsBelow, reworded, rewordedBelow } from "./wording";

const saint = ArchiveSaint.parse({ slug: "nobody", name: "Nobody", sortName: "Nobody", summary: "She was his wife (check back tomorrow). She sang.", life: "## At home\n\nShe was also kind. She was also old." });
const change: Extract<Wording, { saint: string }> = { saint: "nobody", in: "summary", from: " (check back tomorrow)", to: "", why: "It pointed to the next post." };

test("words that leaned on a post give way, and nothing else changes", () => {
  const [told, other] = reworded([saint, { ...saint, slug: "somebody" }], [change, { ...change, in: "life", from: "also kind", to: "kind, $& kind" }]);
  assert.equal(told.summary, "She was his wife. She sang.");
  assert.equal(told.life, "## At home\n\nShe was kind, $& kind. She was also old.");
  assert.deepEqual(other, { ...saint, slug: "somebody" });
});

test("a text that says something else by now, or says it twice, stays as it is", () => {
  const old = { ...change, from: " (come back tomorrow)" }, twice: typeof change = { ...change, in: "life", from: "She was also" };
  assert.deepEqual([change, old, twice].map((one) => fits(saint, one)), [true, false, false]);
  assert.deepEqual(reworded([saint], [old, twice]), [saint]);
  assert.equal(fits({ slug: "nobody", name: "Nobody" }, change), false);
});

test("a name reads one way wherever the archive has it", () => {
  const venabai: Wording = { name: "Venabai", not: ["Vena Bai"], why: "The team writes it as one word." };
  const alt = "Portrait of Sri Vena Bai Swami", portrait = { src: "/media/vena-bai.jpg", width: 9, height: 9, alt, kind: "portrait", ground: "teal", toned: false } as const;
  const [her, disciple, other] = reworded([
    { ...saint, name: "Sri Vena Bai Swami", sortName: "Vena Bai Swami", life: "Vena Bai sang. Nobody sang like Vena Bai.", portrait },
    { ...saint, summary: "He met Vena Bai (check back tomorrow). He sang." },
    saint
  ], [venabai, { ...change, from: "Vena Bai (check back tomorrow)", to: "Vena Bai" }]);
  assert.deepEqual([her.name, her.sortName, her.life, her.portrait?.alt], ["Sri Venabai Swami", "Venabai Swami", "Venabai sang. Nobody sang like Venabai.", "Portrait of Sri Venabai Swami"]);
  assert.equal(disciple.summary, "He met Venabai. He sang.");
  assert.equal(other, saint);
  assert.deepEqual(rewordedBelow([{ id: "D1", caption: "Vena Bai\n#venabai" }], [venabai]), [{ id: "D1", caption: "Venabai\n#venabai" }]);
});

test("a name written in several ways becomes one, whichever way round it stood", () => {
  const his: Wording = { name: "Ramakrishna Paramahamsa", not: ["Paramahansa Ramakrishna", "Ramakrishna Paramahansa", "Ramakrishna Paramhansa"], why: "The way his order writes it." };
  const [told] = reworded([{ ...saint, name: "Sri Paramahansa Ramakrishna", life: "Sri Ramakrishna Paramahansa sang. Ramakrishna Paramhansa was old. Ramakrishna Paramahamsa was kind." }], [his]);
  assert.equal(told.name, "Sri Ramakrishna Paramahamsa");
  assert.equal(told.life, "Sri Ramakrishna Paramahamsa sang. Ramakrishna Paramahamsa was old. Ramakrishna Paramahamsa was kind.");
});

test("a caption gives way in the same manner", () => {
  const post = { id: "D1", caption: "He left home. He did what we no longer tell. He sang.\n#saints" }, below: Extract<Wording, { post: string }> = { post: "D1", in: "caption", from: " He did what we no longer tell.", to: "", why: "His life leaves it out." };
  assert.deepEqual(rewordedBelow([post, { ...post, id: "D2" }], [change, below]).map(({ caption }) => caption), ["He left home. He sang.\n#saints", post.caption]);
  assert.equal(fitsBelow({ caption: "He sang." }, below), false);
});

test("a profile shows the new words", () => {
  const { archive, art, editorial } = readShelves();
  const wording: Wording[] = [change, { ...change, in: "life", from: "also old", to: "old" }];
  const { lead, life } = profileOf(buildLibrary(false, { archive: { ...archive, saints: [...archive.saints, saint] }, art, editorial, wording }), "nobody")!;
  assert.equal(lead, "She was his wife. She sang.");
  assert.match(life!.markdown, /She was old\./);
});
