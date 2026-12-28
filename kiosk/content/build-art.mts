/**
 * Prints the few pictures that belong to the entrance app itself: the sun, the map, the cave and the app's icon.
 *
 *   npx tsx kiosk/content/build-art.mts
 *
 * Output is committed (kiosk/app/src/main/assets/art and res/), so this only needs to run
 * again when the colours or the map change.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { INDIA_STATE_MAP_SHAPES } from "../../lib/india-state-map-shapes";

const here = path.dirname(fileURLToPath(import.meta.url));
const main = path.join(here, "../app/src/main");
const out = path.join(main, "assets/art");

const PAPER = [251, 245, 233];
const SUN = [182, 63, 39];
const LAND = "#efe2c8";
const SHORE = "#d8c5a2";

await Promise.all([mkdir(out, { recursive: true }), mkdir(path.join(main, "res/mipmap-xxxhdpi"), { recursive: true })]);
await Promise.all([buildSun(), buildIndia(), buildCave(), buildIcon()]);
console.log("Artwork written to", path.relative(process.cwd(), out));

async function buildSun() {
  await sun(512, 252).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(out, "sun.webp"));
}

/**
 * A red disc as an old press leaves it: the ink lies a little unevenly, wears off in specks where
 * the disc ends, and the edge is not quite sharp.
 */
function sun(size: number, radius: number) {
  const pixels = Buffer.alloc(size * size * 4);
  const unit = 512 / size;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x * unit;
      const v = y * unit;
      const inside = (radius - Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2)) * unit;
      const rough = (noise(u / 7, v / 7, 1) + noise(u / 3, v / 3, 2) * 0.6) * 1.5;
      const alpha = smooth((inside + rough) / 1.7 + 0.5);
      const cloud = noise(u / 130, v / 130, 3) * 0.6 + noise(u / 47, v / 47, 4) * 0.4;
      const tooth = noise(u / 5.3, v / 5.3, 5) * 0.4 + noise(u / 2.3, v / 2.3, 6) * 0.6;
      // Ink wears off first at the rim, and in a few places where it lay thin from the start.
      const thin = 0.5 * (1 - smooth(inside / 34)) + 0.34 * smooth((cloud - 0.12) / 0.4);
      const speck = smooth((tooth + thin * 0.62 - 0.46) / 0.16);
      const light = cloud * 0.1 + tooth * 0.07;
      const worn = Math.max(0, light) * 0.55 + speck * 0.5;
      const at = (y * size + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) pixels[at + channel] = clamp(mix(SUN[channel] * (1 + Math.min(0, light) * 0.95), PAPER[channel], worn));
      pixels[at + 3] = clamp(alpha * 255);
    }
  }
  return sharp(pixels, { raw: { width: size, height: size, channels: 4 } });
}

/** India as cut paper. map.json tells the app how to place a saint on it with the website's own projection. */
async function buildIndia() {
  const numbers = INDIA_STATE_MAP_SHAPES.flatMap((shape) => (shape.path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number));
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const margin = 26;
  const width = 1080;
  const scale = (width - margin * 2) / (right - left);
  const height = Math.round((bottom - top) * scale + margin * 2);
  const offsetX = margin - left * scale;
  const offsetY = margin - top * scale;
  const shapes = INDIA_STATE_MAP_SHAPES.map((shape) => `<path d="${shape.path}"/>`).join("");
  const place = `transform="translate(${offsetX} ${offsetY}) scale(${scale})"`;
  // Twice the width of the usual panel, for the very fine ones. The others read it at half size.
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height * 2}" viewBox="0 0 ${width} ${height}">
    <g ${place} fill="none" stroke="${SHORE}" stroke-width="${3.4 / scale}" stroke-linejoin="round">${shapes}</g>
    <g ${place} fill="${LAND}" stroke="rgb(${PAPER})" stroke-width="${1.5 / scale}" stroke-linejoin="round">${shapes}</g></svg>`))
    .webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(out, "india.webp"));
  await writeFile(path.join(out, "map.json"), JSON.stringify({ width, height, scale, offsetX, offsetY }));
}

/** Babaji in his cave, for the plan of the museum. cave.png is printed already, on the sand of the map. */
async function buildCave() {
  await sharp(path.join(here, "cave.png")).resize({ width: 900 }).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(out, "cave.webp"));
}

/** The sun on parchment. Android 8 and later cut their own shape from the two layers. */
async function buildIcon() {
  const ground = { r: 239, g: 220, b: 188, alpha: 1 };
  const layer = await sun(432, 118).png().toBuffer();
  await sharp(layer).png({ compressionLevel: 9 }).toFile(path.join(main, "res/mipmap-xxxhdpi/icon_sun.png"));
  const small = await sun(192, 62).png().toBuffer();
  const tile = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect x="8" y="8" width="176" height="176" rx="40" fill="#efdcbc"/></svg>`);
  await sharp({ create: { width: 192, height: 192, channels: 4, background: { ...ground, alpha: 0 } } })
    .composite([{ input: tile }, { input: small }]).png({ compressionLevel: 9 }).toFile(path.join(main, "res/mipmap-xxxhdpi/icon.png"));
}

/** Soft noise around 0, always the same for the same place. Every layer is turned differently, so no grid shows. */
function noise(x: number, y: number, seed: number) {
  const turn = seed * 1.9;
  const u = x * Math.cos(turn) - y * Math.sin(turn) + seed * 17.3;
  const v = x * Math.sin(turn) + y * Math.cos(turn) + seed * 31.7;
  const left = Math.floor(u);
  const top = Math.floor(v);
  const corner = (column: number, row: number) => {
    const angle = chance(left + column, top + row, seed) * Math.PI * 2;
    return Math.cos(angle) * (u - left - column) + Math.sin(angle) * (v - top - row);
  };
  const across = smooth(u - left);
  const down = smooth(v - top);
  return 1.5 * mix(mix(corner(0, 0), corner(1, 0), across), mix(corner(0, 1), corner(1, 1), across), down);
}

function chance(x: number, y: number, seed: number) {
  let value = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 974634777);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function clamp(value: number) { return Math.max(0, Math.min(255, Math.round(value))); }
function mix(from: number, to: number, amount: number) { return from + (to - from) * amount; }
function smooth(value: number) { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); }
