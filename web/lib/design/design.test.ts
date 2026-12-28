import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PosterGround } from "@/lib/library/schema";
import { assorted, centredOn, firstFew, middleOf, mixedFrom } from "./assortment";
import { endOfFace, FRAMINGS, framePicture, liftOf } from "./framing";
import { GROUND_COLOURS, GROUNDS, inkMatrix, PAPER, toneMatrix } from "./grounds";
import { arrangeName, leaningName } from "./names";
import { arrangeTitle, plain } from "./titles";

/** Every letter half as wide as it is high, as in the app's own test. */
const half = (line: string) => line.length * 0.5;
const split = (name: string) => arrangeName(name, half).lines;

test("a short name stays whole", () => {
  assert.deepEqual(split("Dattatreya"), ["Dattatreya"]);
  assert.deepEqual(split("Vena Bai"), ["Vena Bai"]);
});

test("a longer one becomes two lines of much the same length", () => {
  assert.deepEqual(split("Sri Neem Karoli Baba"), ["Sri Neem", "Karoli Baba"]);
  assert.deepEqual(split("Lahiri Mahasaya"), ["Lahiri", "Mahasaya"]);
});

test("little words stay with what they belong to", () => {
  assert.deepEqual(split("Sri Ramdas of Bengal"), ["Sri Ramdas", "of Bengal"]);
  assert.ok(split("Sri Shiva Kumar Swami of Siddaganga Mutt").every((line) => !line.endsWith(" of")));
  assert.ok(split("Sri Nichidatsu Fujii (Fujii Guruji)").every((line) => !line.endsWith("(Fujii")));
});

test("every line fits on the cover, also of the longest names", () => {
  for (const name of ["Shiva", "Sri Padmanabhacharya Ji Phalhari", "Sri Yogiji Maharaj(BAPS-4th Guru after Swaminarayn)", "Sri Sri 108 Parampujya Mahant Sri Lakshman Dasji Maharaj"]) {
    const { lines, size } = arrangeName(name, half);
    assert.ok(lines.length <= 3);
    assert.equal(lines.join(" "), name);
    assert.ok(lines.every((line) => half(line) * size <= 0.8241));
  }
});

test("the last line of a name leans", () => {
  assert.equal(leaningName("Shirdi Sai Baba"), "Shirdi *Sai Baba*");
  assert.equal(leaningName("Dattatreya"), "Dattatreya");
});

test("marks above and below letters do not change where a name breaks", () => {
  assert.equal(arrangeName("Śrī Rādhāramaṇa Caraṇa Dās").size, arrangeName("Sri Radharamana Carana Das").size);
});

test("a title breaks where its two voices meet", () => {
  const lines = (title: string) => arrangeTitle(title).lines.map((line) => line.map(({ text, leans }) => (leans ? `*${text}*` : text)).join(" "));
  assert.deepEqual(lines("Keep Shama *with you*"), ["Keep Shama", "*with you*"]);
  assert.deepEqual(lines("The parable of *the homa bird*"), ["The parable of", "*the homa bird*"]);
  assert.deepEqual(lines("Meher Baba, Mohammed and *the masts*"), ["Meher Baba,", "Mohammed and", "*the masts*"]);
  assert.deepEqual(lines("A song of Rang Avadhoot"), ["A song of", "Rang Avadhoot"]);
  assert.deepEqual(lines("At the Holy Mother’s table"), ["At the Holy", "Mother’s table"]);
  assert.deepEqual(lines("Why does Ganesha create obstacles?"), ["Why does", "Ganesha create", "obstacles?"]);
  assert.deepEqual(lines("The companions of *divine love*"), ["The companions of", "*divine love*"]);
  assert.equal(plain("Keep Shama *with you*"), "Keep Shama with you");
});

test("in an endless row of posters no two neighbours have the same colour", () => {
  const mixed = (grounds: string) => assorted(grounds.split(" ").map((ground) => ({ ground: ground as PosterGround }))).map(({ ground }) => ground);
  for (const grounds of ["clay clay petrol petrol", "indigo indigo indigo clay parchment forest", "clay petrol clay petrol parchment indigo clay rose forest forest", "rose clay rose clay indigo petrol forest indigo"]) {
    const row = mixed(grounds);
    assert.deepEqual(row.toSorted(), grounds.split(" ").toSorted());
    row.forEach((ground, place) => assert.notEqual(ground, row[(place + 1) % row.length], row.join(" ")));
  }
  // What looks well mixed already stays as it came, and so does what cannot be mixed.
  assert.equal(mixed("clay petrol parchment rose indigo").join(" "), "clay petrol parchment rose indigo");
  assert.deepEqual([mixed("clay clay"), mixed("indigo")], [["clay", "clay"], ["indigo"]]);
  // Vermilion and clay are both orange from afar, so something else hangs between them.
  assert.equal(mixed("vermilion clay sky plum").join(" ").match(/vermilion clay|clay vermilion/), null);
});

test("a mixed row can begin with the one that came first, and nobody gets other neighbours", () => {
  const posters = "clay clay petrol petrol indigo clay forest".split(" ").map((ground, name) => ({ name, ground: ground as PosterGround }));
  const [row, mixed] = [mixedFrom(posters), assorted(posters)];
  assert.equal(row[0], posters[0]);
  row.forEach((one, place) => assert.equal(row[(place + 1) % row.length], mixed[(mixed.indexOf(one) + 1) % mixed.length]));
  assert.deepEqual([mixedFrom([]), mixedFrom(posters.slice(0, 1))], [[], posters.slice(0, 1)]);
});

test("a row turns until one of them stands in the middle, and nobody gets other neighbours", () => {
  assert.deepEqual([1, 2, 3, 4, 6, 7].map(middleOf), [0, 0, 1, 1, 2, 3]);
  const row = [..."abcdefg"];
  for (const one of row) {
    const turned = centredOn(one, row);
    assert.equal(turned[3], one);
    turned.forEach((here, place) => assert.equal(row[(row.indexOf(here) + 1) % 7], turned[(place + 1) % 7]));
  }
  assert.deepEqual([centredOn("a", ["a"]), centredOn("b", ["a", "b"]), centredOn("d", row).join("")], [["a"], ["b", "a"], "abcdefg"]);
});

test("of many posters the first few stay as they came, and one of them shows a face", () => {
  const first = (posters: string, most = 4) => firstFew(posters.split(" ").map((name) => {
    const [kind, ground = "parchment"] = name.split(":");
    return { name, ground: ground as PosterGround, picture: { kind: kind === "face" ? "photograph" as const : "scene" as const } };
  }), most).map(({ name }) => name).join(" ");
  assert.equal(first("face:vermilion moon:petrol tigers:rose lamp:sky face:plum"), "face:vermilion moon:petrol tigers:rose lamp:sky");
  assert.equal(first("brick:clay moon:indigo scarf:rose lamp:petrol face:marigold"), "brick:clay moon:indigo scarf:rose face:marigold");
  assert.deepEqual([first("brick moon"), first("face"), first("brick moon scarf", 2)], ["brick moon", "face", "brick moon"]);
  // Who looks like the neighbour comes one place later, as long as somebody else can go first.
  assert.equal(first("moon:petrol lamp:sky tigers:rose face:clay"), "moon:petrol tigers:rose lamp:sky face:clay");
  assert.equal(first("moon:petrol lamp:sky"), "moon:petrol lamp:sky");
  assert.deepEqual(firstFew([], 4), []);
});

test("a window never leaves the picture and keeps its proportions", () => {
  for (const [width, height] of [[1200, 1500], [330, 474], [1600, 900], [500, 2000]]) {
    for (const face of [undefined, [0.05, 0.05, 0.3, 0.3], [0.95, 0.95, 0.1, 0.1], [0.5, 0.4, 0.9, 0.9]] as const) {
      for (const framing of Object.values(FRAMINGS)) {
        const view = framePicture({ width, height, face: face && [...face] }, framing);
        assert.ok(view.x >= 0 && view.y >= 0 && view.x + view.w <= 1.0001 && view.y + view.h <= 1.0001);
        assert.ok(Math.abs((view.w * width) / (view.h * height) - framing.ratio) < 0.001);
      }
    }
  }
});

test("a cut shows nothing beyond the part of a picture that it may show", () => {
  const within: [number, number, number, number] = [0.2, 0.1, 0.6, 0.55], [left, top, wide, high] = within;
  for (const framing of Object.values(FRAMINGS)) for (const face of [undefined, [0.45, 0.35, 0.25, 0.2], [0.1, 0.9, 0.2, 0.2]] as const) {
    const view = framePicture({ width: 900, height: 1300, face: face && [...face], within }, framing);
    assert.ok(view.x >= left - 0.0001 && view.y >= top - 0.0001 && view.x + view.w <= left + wide + 0.0001 && view.y + view.h <= top + high + 0.0001);
    assert.ok(Math.abs((view.w * 900) / (view.h * 1300) - framing.ratio) < 0.001);
  }
});

test("only a very close portrait moves up", () => {
  assert.equal(liftOf({ width: 1080, height: 1350, face: [0.5, 0.36, 0.29, 0.23] }), 0);
  assert.ok(liftOf({ width: 1080, height: 1350, face: [0.5, 0.5, 0.75, 0.6] }) > 0.1);
});

test("words begin below a face that reaches far down", () => {
  assert.ok(endOfFace({ width: 330, height: 474, face: [0.5, 0.38, 0.16, 0.11] }, FRAMINGS.opening) < 0.62);
  assert.ok(endOfFace({ width: 1440, height: 871, face: [0.51, 0.72, 0.16, 0.26] }, FRAMINGS.opening) > 0.8);
  assert.equal(endOfFace({ width: 330, height: 474 }, FRAMINGS.opening), 0);
});

test("the inks print on the colours of the tokens", () => {
  const tokens = readFileSync("styles/tokens.css", "utf8");
  for (const ground of GROUNDS) {
    const block = tokens.match(new RegExp(`\\[data-ground="${ground}"\\] \\{([^}]*)\\}`))![1];
    assert.equal(block.match(/--surface: (#\w+)/)![1], GROUND_COLOURS[ground].surface);
    assert.equal(block.match(/--text: (#\w+)/)![1], GROUND_COLOURS[ground].text);
  }
  assert.equal(tokens.match(/\[data-ground="paper"\] \{[^}]*--surface: (#\w+)/)![1], PAPER);
});

test("the side behind a film is far lighter than the sun on it", () => {
  const tokens = readFileSync("styles/tokens.css", "utf8");
  const light = (hex: string) => [1, 3, 5].reduce((sum, start) => sum + Number.parseInt(hex.slice(start, start + 2), 16), 0) / 3;
  for (const ground of PosterGround.options) {
    const [, surface, pale] = tokens.match(new RegExp(`\\[data-ground="${ground}"\\] \\{[^}]*--surface: (#\\w+)[^}]*--pale: (#\\w+)`)) ?? assert.fail(`${ground} has no pale one`);
    assert.ok(light(pale) > 190 && light(pale) - light(surface) > 20, `${ground} ${light(pale) - light(surface)}`);
  }
});

test("a portrait has the same ink on the web and in the museum", { skip: !existsSync("../docs/design/exchange/app/covers.html") }, () => {
  const page = readFileSync("../docs/design/exchange/app/covers.html", "utf8");
  const theirs = (id: string) => page.match(new RegExp(`id="${id}"><feColorMatrix values="([^"]*)"`))![1].split(/\s+/).map(Number);
  const ours = (matrix: string) => matrix.split(/\s+/).map(Number);
  assert.deepEqual(ours(inkMatrix("night")), theirs("on-dark"));
  assert.deepEqual(ours(inkMatrix("parchment")), theirs("on-parchment"));
  for (const ground of ["parchment", "oxblood", "teal", "forest", "night"] as const) assert.deepEqual(ours(toneMatrix(ground)), theirs(`tone-${ground}`));
});

test("the rule for a cover's colour is still the museum's", { skip: !existsSync("../docs/design/exchange/app/cover-ground.ts") }, () => {
  const rule = (file: string) => readFileSync(file, "utf8").match(/export function coverGround[\s\S]*/)![0].replace(/\s+/g, " ");
  assert.equal(rule("lib/design/cover-ground.ts"), rule("../docs/design/exchange/app/cover-ground.ts"));
});
