/**
 * Cuts the entrance app's artwork from the website's own paintings.
 *
 *   npx tsx kiosk/content/build-art.mts
 *
 * Output is committed (kiosk/app/src/main/assets/art), so this only needs to run
 * again when the paintings change.
 */
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { INDIA_STATE_MAP_SHAPES } from "../../lib/india-state-map-shapes";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "../app/src/main/assets/art");
const cache = path.join(here, "../.cache/files");
const site = "https://hindusaints.org";
const WIDTH = 1080;
const HEIGHT = 1920;
const NIGHT = "#050914";

type Raw = { data: Buffer; width: number; height: number };
const rowAverages = new WeakMap<Raw, number[]>();

await mkdir(out, { recursive: true });
const seeker = await painting("/media/media/2026-08-03/homepage-hero-concept-fd7a10da-58b6-434f-806e-a77c0c883093.png");
const satsang = await painting("/media/media/2026-08-03/homepage-hero-concept-1-1-5781d7d4-5038-4d2c-9452-d5057133b44a.png");

await Promise.all([buildSkyAndRiver(), buildMoon(), buildHalo(), buildIndia(), buildEmblem()]);
console.log("Artwork written to", path.relative(process.cwd(), out));

/** River and sky are one tall picture cut in two, so the camera can tilt between them without a seam. */
async function buildSkyAndRiver() {
  const river = await raw(sharp(seeker).extract({ left: 3400, top: 0, width: 1582, height: 2813 }).resize(WIDTH, HEIGHT, { fit: "fill", kernel: "lanczos3" }));
  // Stars from the same painting, away from the temple, flipped so its first row continues the river's.
  const stars = await raw(sharp(seeker).extract({ left: 2200, top: 0, width: 800, height: 1422 }).resize(WIDTH, HEIGHT, { fit: "fill", kernel: "lanczos3" }).flip());
  const riverTop = averageColour(river, 0, 90, 0, 860);
  const sky = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y += 1) {
    const toRiver = smooth((y - (HEIGHT - 620)) / 620);
    for (let x = 0; x < WIDTH; x += 1) {
      const index = (y * WIDTH + x) * 3;
      const away = Math.hypot((x - 540) / 760, (y - 760) / 1150);
      const shade = 1 - 0.5 * smooth(Math.min(1, away)) * (1 - toRiver);
      for (let channel = 0; channel < 3; channel += 1) {
        // Keep each star's own light, but let the night behind it take the river's colour near the join.
        const star = stars.data[index + channel];
        const night = averageOfRow(stars, y, channel);
        const base = night * shade * (1 - toRiver) + riverTop[channel] * toRiver;
        sky[index + channel] = clamp(base + (star - night) * (0.85 + 0.15 * toRiver));
      }
    }
  }
  // The last rows mirror the river's first ones, wherever the river shows only sky.
  const blend = 110;
  for (let y = 0; y < blend; y += 1) {
    const amount = smooth((blend - y) / blend);
    for (let x = 0; x < WIDTH; x += 1) {
      const from = (y * WIDTH + x) * 3;
      const to = ((HEIGHT - 1 - y) * WIDTH + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) sky[to + channel] = clamp(sky[to + channel] * (1 - amount) + river.data[from + channel] * amount);
    }
  }
  await jpeg("river.jpg", sharp(river.data, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } }), 86);
  await jpeg("sky.jpg", sharp(sky, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } }), 84);
}

/**
 * A whole moon with the painting's gold-leaf grain. The painted disc is partly hidden behind the
 * sage, so its grain is lifted from the clear quarter and laid over a light of its own.
 */
async function buildMoon() {
  const size = 760;
  const half = size / 2;
  const radius = 510;
  const quarter = sharp(satsang).extract({ left: 4075 + 750 - radius, top: 800 + 730 - radius, width: radius, height: radius }).resize(half, half);
  const sharpGrain = await raw(quarter.clone());
  const soft = await raw(quarter.clone().blur(26));
  const moon = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const distance = Math.hypot(dx, dy);
      const index = (y * size + x) * 4;
      if (distance > 1) continue;
      const qx = x < half ? x : size - 1 - x;
      const qy = y < half ? y : size - 1 - y;
      const g = (qy * half + qx) * 3;
      // Grain near the painted edge belongs to the outline, so fade it out there.
      const grainAmount = 1.5 * (1 - smooth((distance - 0.86) / 0.1)) * smooth((distance - 0.02) / 0.16);
      const lit = Math.max(0, 1 - Math.hypot(dx + 0.26, dy + 0.4) / 1.55);
      const bands = 0.035 * Math.sin(dy * 7 + Math.sin(dx * 3.1 + 0.6) * 1.1) + 0.02 * Math.sin(dy * 15 + dx * 4.2);
      const light = Math.min(1, Math.max(0, lit * 1.12 + bands));
      const rim = smooth((distance - 0.78) / 0.22) * 0.2;
      const deep = [176, 112, 40];
      const middle = [232, 176, 88];
      const bright = [255, 224, 154];
      for (let channel = 0; channel < 3; channel += 1) {
        const base = light < 0.5 ? mix(deep[channel], middle[channel], light * 2) : mix(middle[channel], bright[channel], light * 2 - 1);
        const grain = (sharpGrain.data[g + channel] - soft.data[g + channel]) * grainAmount;
        moon[index + channel] = clamp((base + grain) * (1 - rim));
      }
      moon[index + 3] = clamp(255 * smooth((1 - distance) * half / 1.6));
    }
  }
  await sharp(moon, { raw: { width: size, height: size, channels: 4 } }).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(out, "moon.webp"));
}

/** Engraved rings around the moon, after the ones in the site's paintings. Drawn to turn slowly. */
async function buildHalo() {
  const size = 1000;
  const c = size / 2;
  const petals = 32;
  const lines: string[] = [];
  const ring = (radius: number, opacity: number, width: number, dash = "") =>
    `<circle cx="${c}" cy="${c}" r="${radius}" stroke-opacity="${opacity}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}" stroke-linecap="round"` : ""}/>`;
  lines.push(ring(330, 0.75, 1.6), ring(337, 0.32, 1), ring(392, 0.42, 1.1), ring(438, 0.8, 3.2, `0.1 ${(2 * Math.PI * 438 / 144 - 0.1).toFixed(4)}`), ring(470, 0.2, 1));
  for (let index = 0; index < petals; index += 1) {
    const turn = (360 / petals) * index;
    const wide = Math.PI * 337 / petals * 0.96;
    const long = index % 4 === 0;
    const tip = long ? 86 : 52;
    lines.push(`<g transform="rotate(${turn} ${c} ${c})">
      <path d="M${c - wide} ${c - 338} C${c - wide} ${c - 338 - tip * 0.52}, ${c - wide * 0.3} ${c - 338 - tip * 0.72}, ${c} ${c - 338 - tip} C${c + wide * 0.3} ${c - 338 - tip * 0.72}, ${c + wide} ${c - 338 - tip * 0.52}, ${c + wide} ${c - 338}" stroke-opacity="${long ? 0.85 : 0.5}" stroke-width="${long ? 1.8 : 1.3}"/>
      <path d="M${c} ${c - 344} L${c} ${c - 338 - tip * 0.55}" stroke-opacity=".35" stroke-width="1"/>
      <circle cx="${c}" cy="${c - 338 - tip - 9}" r="${long ? 3 : 1.8}" fill="#ffd98a" stroke="none" fill-opacity="${long ? 0.95 : 0.7}"/>
    </g>`);
  }
  await sharp(svg(size, size, `
    <defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>
    <g fill="none" stroke="#f1b545" opacity=".5" filter="url(#glow)">${lines.join("")}</g>
    <g fill="none" stroke="#f3c56f">${lines.join("")}</g>`))
    .webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(out, "halo.webp"));
}

/** India engraved in gold. map.json tells the app how to place a saint on it with the website's own projection. */
async function buildIndia() {
  const numbers = INDIA_STATE_MAP_SHAPES.flatMap((shape) => (shape.path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number));
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const margin = 26;
  const scale = (WIDTH - margin * 2) / (right - left);
  const height = Math.round((bottom - top) * scale + margin * 2);
  const offsetX = margin - left * scale;
  const offsetY = margin - top * scale;
  const shapes = INDIA_STATE_MAP_SHAPES.map((shape) => `<path d="${shape.path}"/>`).join("");
  const place = `transform="translate(${offsetX} ${offsetY}) scale(${scale})"`;
  await sharp(svg(WIDTH, height, `
    <defs>
      <filter id="g" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${9 / scale}"/></filter>
      <radialGradient id="f" gradientUnits="userSpaceOnUse" cx="270" cy="270" r="330"><stop offset="0" stop-color="#6a4a1f" stop-opacity=".55"/><stop offset=".7" stop-color="#33240f" stop-opacity=".5"/><stop offset="1" stop-color="#1c1a1c" stop-opacity=".5"/></radialGradient>
    </defs>
    <g ${place} fill="none" stroke="#f1b545" stroke-opacity=".42" stroke-width="3" filter="url(#g)">${shapes}</g>
    <g ${place} fill="url(#f)" stroke="none">${shapes}</g>
    <g ${place} fill="none" stroke="#f1c46b" stroke-opacity=".5" stroke-width=".6" stroke-linejoin="round">${shapes}</g>`))
    .webp({ quality: 84, alphaQuality: 88 }).toFile(path.join(out, "india.webp"));
  await writeFile(path.join(out, "map.json"), JSON.stringify({ width: WIDTH, height, scale, offsetX, offsetY }));
}

/** The emblem is drawn in gold on a dark tile. Its brightness becomes its transparency. */
async function buildEmblem() {
  const size = 256;
  const source = await raw(sharp(path.join(here, "../../public/images/hindu-saints-logo.png")).flatten({ background: "#02040b" }).resize(size, size, { fit: "contain", background: "#02040b" }));
  const emblem = Buffer.alloc(size * size * 4);
  for (let index = 0; index < size * size; index += 1) {
    const red = source.data[index * 3];
    const alpha = Math.min(1, Math.max(0, (red - 14) / 190));
    emblem[index * 4] = clamp(Math.min(255, red / Math.max(alpha, 0.35)));
    emblem[index * 4 + 1] = clamp(source.data[index * 3 + 1] / Math.max(alpha, 0.35));
    emblem[index * 4 + 2] = clamp(source.data[index * 3 + 2] / Math.max(alpha, 0.35));
    emblem[index * 4 + 3] = clamp(alpha * 255);
  }
  await sharp(emblem, { raw: { width: size, height: size, channels: 4 } }).webp({ quality: 92, alphaQuality: 95 }).toFile(path.join(out, "emblem.webp"));
}

async function raw(image: sharp.Sharp): Promise<Raw> {
  const { data, info } = await image.removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function averageColour(image: Raw, top: number, bottom: number, left: number, right: number) {
  const sum = [0, 0, 0];
  for (let y = top; y < bottom; y += 1) for (let x = left; x < right; x += 1) for (let channel = 0; channel < 3; channel += 1) sum[channel] += image.data[(y * image.width + x) * 3 + channel];
  return sum.map((value) => value / ((bottom - top) * (right - left)));
}

function averageOfRow(image: Raw, y: number, channel: number) {
  let rows = rowAverages.get(image);
  if (!rows) {
    rows = Array.from({ length: image.height * 3 }, () => 0);
    for (let row = 0; row < image.height; row += 1) {
      const top = Math.max(0, row - 60);
      const colour = averageColour(image, top, Math.min(image.height, row + 60), 0, image.width);
      for (let index = 0; index < 3; index += 1) rows[row * 3 + index] = colour[index];
    }
    rowAverages.set(image, rows);
  }
  return rows[y * 3 + channel];
}

async function jpeg(name: string, image: sharp.Sharp, quality: number) {
  await image.jpeg({ quality, progressive: false, optimiseCoding: true, trellisQuantisation: true, overshootDeringing: true, quantisationTable: 3, chromaSubsampling: "4:4:4" }).toFile(path.join(out, name));
}

function svg(width: number, height: number, body: string) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`);
}

function clamp(value: number) { return Math.max(0, Math.min(255, Math.round(value))); }
function mix(from: number, to: number, amount: number) { return from + (to - from) * amount; }
function smooth(value: number) { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); }

async function painting(src: string) {
  const file = path.join(cache, src);
  if (!await access(file).then(() => true, () => false)) {
    const response = await fetch(site + src);
    if (!response.ok) throw new Error(`${src} answered ${response.status}`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
  }
  return file;
}
