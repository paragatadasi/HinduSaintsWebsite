import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { groundAt, held, LAYERS, lightAt, placeIn, presence, restOf, SKY, travelled, wayTo, wordsAt } from "./day";
import { along, HOURS, MOON, near, orbIn, panoramaView, ring, SKIES, SUN } from "./landscape";

const day = Array.from({ length: 800 }, (_, index) => index / 200);
/** Windows of the panorama, as --height-panorama gives them on a phone, a tablet, a laptop and a large screen. */
const WINDOWS = [[360, 556], [390, 656], [430, 744], [719, 832], [720, 500], [834, 500], [1080, 624], [1440, 720], [1920, 921], [2560, 1229]];

test("the day closes on itself, and nothing in the sky jumps", () => {
  const seen = (hour: number) => {
    const { sun, moon, sky, over, suns, moonlight, night, dark, cuts, birds, shine, thread, drift } = lightAt(hour);
    // Where the sun and the moon are does not matter while they are out, or below the horizon.
    const up = Math.max(...suns), [x, y, size] = up ? sun : [0, 0, 0], risen = Math.max(0, moon[1] + moon[2] / 2);
    return [(sky + over) / 18, x * up * 0.02, y * up * 0.02, size * up * 0.02, risen * moonlight * 0.005, night, dark, cuts, birds, shine.day, shine.night, thread, drift * 0.2, up];
  };
  const steps = [...day, 0];
  for (let index = 1; index < steps.length; index += 1) {
    const [one, other] = [seen(steps[index - 1]), seen(steps[index])];
    // The last sky is the first one, painted a second time.
    one.forEach((value, part) => assert.ok(Math.abs(value - other[part]) < 0.09 || (part === 0 && index === steps.length - 1), `${steps[index]}: ${part} goes from ${value} to ${other[part]}`));
  }
  assert.deepEqual(SKY[0], SKY.at(-1));
  assert.equal(lightAt(0).drift, 0);
});

test("one sun is whole at every hour, unless it is below the horizon", () => {
  for (const hour of day) {
    const { suns } = lightAt(hour), whole = Math.max(...suns);
    if (hour < 3.3 || hour > 3.6) assert.equal(whole, 1, `${hour}`);
    if (hour > 3.46 && hour < 3.5) assert.equal(whole, 0, `${hour}`);
  }
  for (const [width, height] of WINDOWS) {
    const view = panoramaView(width, height);
    for (const hour of [3.4, 3.46, 3.5, 3.55]) {
      const { y, size } = orbIn(along(SUN, hour), view);
      assert.ok(y + size / 2 < 0, `the sun is in sight at ${hour}`);
    }
    const { y, size } = orbIn(along(MOON, MOON[0][0]), view);
    assert.ok(y + size / 2 < 0);
  }
});

test("there is ground from side to side at every hour, in every window", () => {
  for (const [width, height] of WINDOWS) {
    const poses = placeIn(panoramaView(width, height));
    for (const hour of day) {
      const bands = LAYERS.flatMap((layer, index) => {
        if (!layer.strip || layer.far) return [];
        const { left, width: wide, travel } = poses[index]!, away = near(layer.hour, hour), from = left + away * travel;
        // The torn ends are a little shorter than the drawing.
        return [{ from: from + 0.055 * wide, to: from + 0.945 * wide, seen: presence(layer, away) }];
      });
      let open = 0;
      for (let x = 0; x < width; x += width / 200) open += bands.reduce((left, { from, to, seen }) => (from <= x && x <= to ? left * (1 - seen) : left), width / 200);
      assert.ok(open < width * 0.012, `${width} x ${height}, hour ${hour}: ${Math.round(open)} pixels without land`);
    }
  }
});

test("the ground goes exactly as far as the finger, and what stands on it goes along", () => {
  for (const [width, height] of WINDOWS) {
    const poses = placeIn(panoramaView(width, height));
    LAYERS.forEach(({ firm }, index) => firm && assert.equal(poses[index]!.travel, width));
  }
  assert.deepEqual(HOURS.map((_, hour) => LAYERS.filter((layer) => layer.hour === hour && layer.firm).length), [4, 1, 1, 1]);
});

test("nobody sees anything of a scene an hour later", () => {
  for (const [width, height] of WINDOWS) {
    const poses = placeIn(panoramaView(width, height));
    LAYERS.forEach((layer, index) => {
      const pose = poses[index];
      if (!pose || presence(layer, 1) < 0.01) return;
      assert.ok(pose.left + pose.width - pose.travel <= 0 && pose.left + pose.travel >= width, `${layer.src} in ${width} x ${height}`);
    });
  }
});

test("the words can be read on the sky they stand on", () => {
  // The inks are those of styles/tokens.css: text, accent.
  const INKS = { marigold: ["#2a1d14", "#7c2414"], celadon: ["#153d34", "#842415"], night: ["#f8ecd6", "#f3be75"] };
  HOURS.forEach((_, hour) => {
    const [, above, below] = SKIES.find(([when]) => when === hour)!;
    // The words end above the middle of the window, the small line with its count stands near the top.
    for (const [ink, deepest] of [[0, 0.62], [1, 0.25]]) {
      for (const part of [0, deepest / 0.74]) {
        const ratio = contrast(INKS[groundAt(hour) as keyof typeof INKS][ink], blend(above, below, part));
        assert.ok(ratio >= 4.5, `hour ${hour}, ink ${ink}, ${part}: ${ratio.toFixed(2)}`);
      }
    }
  });
  assert.equal(groundAt(4), groundAt(0));
  assert.deepEqual([wordsAt(0), wordsAt(1)], [1, 0]);
});

test("the night of the landscape is the night of the Constellation", () => {
  const [, midnight] = /--midnight: (#[0-9a-f]{6});/.exec(readFileSync("styles/tokens.css", "utf8"))!;
  assert.deepEqual(SKIES.find(([when]) => when === 3)!.slice(1), [midnight, midnight]);
  // At its own hour the engraved night is all but whole, and nothing of it is left by day.
  assert.ok(lightAt(3).dark > 0.99);
  assert.deepEqual([0, 1, 2].map((hour) => lightAt(hour).dark), [0, 0, 0]);
});

test("a day that was let go comes to rest at a stop", () => {
  const all = [0, 1, 2, 3];
  const [back, stay] = [restOf(all, 0.1, 0.1, 0), restOf(all, 2, 0, 0)];
  assert.ok(back.stop === 0 && Math.abs(back.by + 0.1) < 1e-9);
  assert.deepEqual(stay, { stop: 2, by: 0 });
  assert.equal(restOf(all, 0.3, 0.3, 0).stop, 1);
  assert.equal(restOf(all, 0.05, 0.05, 1.5).stop, 1);
  assert.equal(restOf(all, 0.6, 0.6, -2).stop, 0);
  assert.equal(restOf(all, 3.7, -0.3, 0).stop, 3);
  assert.equal(restOf(all, 0, -1, 0).stop, 0);
  assert.ok(Math.abs(restOf(all, 3.8, 0.8, 0).by - 0.2) < 1e-9);
  // Without a pilgrimage at dawn, whoever goes on from the night passes it and comes to the day.
  assert.deepEqual(restOf([1, 2, 3], 3.25, 0.25, 0), { stop: 0, by: 1.75 });
  assert.equal(restOf([1, 2, 3], 0.75, -0.25, 0).stop, 2);
});

test("Next always goes on, and a name takes the shortest way", () => {
  assert.equal(wayTo(1, 3, 1), 2);
  assert.equal(wayTo(3, 1, -1), -2);
  assert.equal(wayTo(0, 3), 1);
  assert.equal(wayTo(3, 0), -1);
  assert.equal(ring(3 + wayTo(1, 3)), 1);
});

test("a movement goes on from the speed it had, never past its goal, and ends slowly", () => {
  for (const by of [1, -0.4, 2]) {
    for (const speed of [0, 9, -9]) {
      const begun = held(by, speed);
      assert.ok(travelled(by, begun, 0) === 0);
      assert.ok(Math.abs(travelled(by, begun, 1) - by) < 1e-9);
      assert.ok(Math.abs(travelled(by, begun, 0.001) / 0.001 - begun) < 0.02 * (1 + Math.abs(begun)));
      for (let part = 0; part <= 1; part += 0.01) assert.ok(Math.abs(travelled(by, begun, part)) <= Math.abs(by) + 1e-9);
      assert.ok(Math.abs(travelled(by, begun, 0.99) - by) < 0.01);
    }
  }
});

/** The colour between two others as a browser mixes it, and how well one can be told from another (WCAG 2). */
const channels = (hex: string) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
const blend = (one: string, other: string, part: number) => `#${channels(one).map((value, axis) => Math.round(value + (channels(other)[axis] - value) * part).toString(16).padStart(2, "0")).join("")}`;
const luminance = (hex: string) => channels(hex).map((value) => value / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)).reduce((sum, value, axis) => sum + value * [0.2126, 0.7152, 0.0722][axis], 0);
function contrast(one: string, other: string) {
  const [light, dark] = [luminance(one), luminance(other)].sort((left, right) => right - left);
  return (light + 0.05) / (dark + 0.05);
}
