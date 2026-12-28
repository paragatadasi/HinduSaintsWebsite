import assert from "node:assert/strict";
import { test } from "node:test";
import { standsAt, sunStandsAt } from "./entrance";
import { HOURS, orbIn, panoramaView, poseIn, sceneAt } from "./landscape";

/** What a browser makes of a length in a window of this size. */
const inPixels = (length: string, width: number, height: number) =>
  Number(new Function("min", "max", "calc", `return ${length.replace(/(-?[\d.]+)cqw/g, (_, part) => `(${(Number(part) * width) / 100})`).replace(/(-?[\d.]+)cqh/g, (_, part) => `(${(Number(part) * height) / 100})`)}`)(Math.min, Math.max, (value: number) => value));

/** Phones, a tablet on its side and upright, laptops, and a window far wider than it is high. */
const WINDOWS = [[320, 576], [390, 576], [430, 596], [719, 787], [720, 500], [1024, 500], [1280, 512], [1440, 576], [2560, 720]];

test("without measuring, everything stands where the panorama on Home would put it", () => {
  for (const [width, height] of WINDOWS) for (const name of HOURS) {
    const view = panoramaView(width, height), { layers, sun } = sceneAt(name), close = (one: number, other: number, what: string) => assert.ok(Math.abs(one - other) < 0.2, `${name} in ${width} × ${height}: ${what} is ${one}, not ${other}`);
    for (const layer of layers) {
      const pose = poseIn(layer, view), standing = standsAt(layer, view.tall);
      assert.equal(Boolean(pose), Boolean(standing), layer.src);
      if (!pose || !standing) continue;
      const [left, foot, wide] = [standing.left, standing.foot, standing.wide].map((length) => inPixels(length, width, height));
      close(left, pose.left, `the left side of ${layer.src}`);
      close(foot, pose.bottom, `the foot of ${layer.src}`);
      close(wide, pose.width, `the width of ${layer.src}`);
      if (pose.height) close(inPixels(standing.high!, width, height), pose.height, `the height of ${layer.src}`);
    }
    const orb = orbIn(sun, view), stands = sunStandsAt(sun, view.tall);
    close(inPixels(stands.left, width, height), orb.x - orb.size / 2, "the left side of the sun");
    close(inPixels(stands.foot, width, height), orb.y - orb.size / 2, "the foot of the sun");
    close(inPixels(stands.wide, width, height), orb.size, "the size of the sun");
  }
});
