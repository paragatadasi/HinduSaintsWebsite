import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { getPlaces } from "@/lib/library";
import { nameOfPlace, shapeOfPlace, spotOfPlace } from "./drawn";
import { spotOf, type Spot } from "./projection";

const drawing = readFileSync(new URL("./india.svg", import.meta.url), "utf8");
const land = ringsOf(/id="land"[^>]* d="([^"]+)"/.exec(drawing)![1]);

test("places at the coast lie at the coast of the drawing", () => {
  const coast = [
    { name: "Dwarka", latitude: 22.244, longitude: 68.968, sea: { x: -1, y: 0 } },
    { name: "Kanyakumari", latitude: 8.078, longitude: 77.541, sea: { x: 0, y: 1 } },
    { name: "Chennai", latitude: 13.05, longitude: 80.283, sea: { x: 1, y: 0 } },
    { name: "Puri", latitude: 19.795, longitude: 85.83, sea: { x: 0.7, y: 0.7 } }
  ];
  for (const { name, sea, ...position } of coast) {
    const { x, y } = spotOf(position);
    assert.ok(isNearLand({ x, y }, 3), `${name} lies in the sea`);
    assert.ok(!isNearLand({ x: x + 10 * sea.x, y: y + 10 * sea.y }, 3), `${name} lies too far inland`);
  }
});

test("every place that is drawn lies in India, and no state is a point", async () => {
  const places = await getPlaces();
  const drawn = places.flatMap((place) => ({ place, spot: spotOfPlace(place) })).filter(({ spot }) => spot);
  assert.ok(drawn.length > 30);
  for (const { place, spot } of drawn) {
    assert.equal(place.scope, "place", place.name);
    assert.ok(isNearLand(spot!, 3), `${place.name} lies in the sea`);
  }
});

test("a state that is tinted has a shape in the drawing", async () => {
  const shapes = (await getPlaces()).flatMap((place) => shapeOfPlace(place) ?? []);
  assert.ok(shapes.length > 8);
  for (const shape of shapes) assert.ok(drawing.includes(`id="${shape}"`), shape);
});

test("a name ends where its region begins", () => {
  assert.deepEqual(nameOfPlace({ name: "Kutabpur, West Bengal, India" }), { title: "Kutabpur", region: "West Bengal" });
  assert.deepEqual(nameOfPlace({ name: "Shirdi", region: "Maharashtra" }), { title: "Shirdi", region: "Maharashtra" });
  assert.deepEqual(nameOfPlace({ name: "Golconda, Hyderabad", region: "Telangana" }), { title: "Golconda", region: "Hyderabad, Telangana" });
  assert.deepEqual(nameOfPlace({ name: "Bhadrachalam, Telangana, India", region: "Telangana" }), { title: "Bhadrachalam", region: "Telangana" });
  assert.deepEqual(nameOfPlace({ name: "Alandi" }), { title: "Alandi", region: undefined });
});

/** Inside of a ring, or not further from its line. */
const isNearLand = (point: Spot, far: number) => land.some((ring) => isInside(point, ring) || ring.some((corner, index) => fromLine(point, corner, ring[(index + 1) % ring.length]) < far));

function fromLine({ x, y }: Spot, from: Spot, to: Spot) {
  const [wide, high] = [to.x - from.x, to.y - from.y];
  const along = Math.max(0, Math.min(1, ((x - from.x) * wide + (y - from.y) * high) / (wide ** 2 + high ** 2 || 1)));
  return Math.hypot(from.x + along * wide - x, from.y + along * high - y);
}

function isInside({ x, y }: Spot, ring: Spot[]) {
  let inside = false;
  ring.forEach((one, index) => {
    const other = ring[(index + 1) % ring.length];
    if (one.y > y !== other.y > y && x < ((other.x - one.x) * (y - one.y)) / (other.y - one.y) + one.x) inside = !inside;
  });
  return inside;
}

/** The corners of the drawing, whose rounded lines are written in relative steps. */
function ringsOf(path: string): Spot[][] {
  return path.split(/(?=M)/).map((ring) => {
    const corners: Spot[] = [];
    let here: Spot = { x: 0, y: 0 };
    for (const [, command, list] of ring.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const numbers = (list.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      const step = { M: 2, q: 4, t: 2 }[command] ?? Infinity;
      for (let end = step; end <= numbers.length; end += step) {
        const [x, y] = numbers.slice(end - 2, end);
        here = command === "M" ? { x, y } : { x: here.x + x, y: here.y + y };
        corners.push(here);
      }
    }
    return corners;
  });
}
