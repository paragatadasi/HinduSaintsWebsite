/**
 * Builds the content pack that ships inside the entrance app: content.json plus
 * every image, already cut to the exact size it is drawn at.
 *
 *   npx tsx kiosk/content/build-pack.mts                      whole archive
 *   npx tsx kiosk/content/build-pack.mts --stories 40         only the 40 newest stories get all their slides
 *   npx tsx kiosk/content/build-pack.mts --from https://hindusaints.org/api/kiosk/content
 *
 * The app cuts imported pictures by the same rules (image/Original.kt), and its CuttingTest holds the two together.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { access, copyFile, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import sharp from "sharp";
import type { KioskContent, KioskImage } from "../../lib/kiosk-content";
import { collectFromPages, inParallel } from "./from-pages";
import { namesInCms } from "./names";
import { readReels } from "./reels";

export const SIZES = {
  hero: { width: 1080, height: 1350, quality: 82 },
  face: { width: 200, height: 200, quality: 86 },
  cover: { width: 336, height: 420, quality: 80 },
  slide: { width: 1080, quality: 80 }
} as const;

type Role = keyof typeof SIZES;
type Face = [x: number, y: number, width: number, height: number, confidence: number];
type FaceReport = Record<string, { w: number; h: number; faces: Face[] }>;

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.join(here, "../../web");
const run = promisify(execFile);
const DOWNLOADS = 6;

const { values: options } = parseArgs({
  options: {
    site: { type: "string", default: "https://hindusaints.org" },
    from: { type: "string" },
    out: { type: "string", default: path.join(here, "../app/src/pack/assets/pack") },
    cache: { type: "string", default: path.join(here, "../.cache") },
    stories: { type: "string" }
  }
});

const started = Date.now();
const content = options.from
  ? await fetchContent(options.from)
  : await collectFromPages(options.site, options.cache);
const inCms = await namesInCms(web, content.saints.map(({ id }) => id));
const films = (await readReels(web)).filter((reel) => !content.stories.some((story) => story.id === reel.id && story.video)).map((reel) => ({ ...reel, saints: reel.saints.map(inCms) }));
// Posts for the museum alone. The file and its pictures are private, like the plan: they are never on the website or in the repository.
const museumOnly = JSON.parse(await readFile(path.join(options.out, "museum-only.json"), "utf8").catch(() => "{\"stories\":[]}")) as { stories: typeof films };
const reels = [...films, ...museumOnly.stories];
const slideStories = options.stories ? content.stories.slice(0, Number(options.stories)) : content.stories;

const jobs = new Map<string, { role: Role; src: string; focus?: KioskImage["focus"] }>();
const need = (role: Role, src: string, focus?: KioskImage["focus"]) => jobs.set(`${role}/${keyOf(src)}.jpg`, { role, src, focus });
for (const saint of content.saints) {
  if (!saint.portrait) continue;
  need("hero", saint.portrait.src, saint.portrait.focus);
  need("face", saint.portrait.src, saint.portrait.focus);
}
content.stories.forEach((story) => need("cover", story.slides[0]));
reels.forEach((reel) => need("cover", reel.slides[0]));
[...slideStories, ...reels].forEach((story) => story.slides.forEach((slide) => need("slide", slide)));

const sources = [...new Set([...jobs.values()].map((job) => job.src))];
await inParallel(sources, DOWNLOADS, async (src) => { await sourceFile(src); });
const faces = await findFaces(content.saints.flatMap((saint) => saint.portrait ? [saint.portrait.src] : []));

const faceInHero: Record<string, number[]> = {};
for (const { portrait } of content.saints) {
  if (portrait) faceInHero[keyOf(portrait.src)] = await locateFace(portrait);
}

// Films of reels go in as they are.
const filmFiles = [...content.stories, ...reels].flatMap((story) => story.video ? [story.video] : []);
await inParallel(filmFiles, 2, async (src) => {
  const target = path.join(options.out, "film", `${keyOf(src)}.mp4`);
  if (await exists(target)) return;
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(await sourceFile(src), target);
});

let made = 0;
await inParallel([...jobs], os.availableParallelism(), async ([name, job]) => {
  const target = path.join(options.out, name);
  if (await exists(target)) return;
  await mkdir(path.dirname(target), { recursive: true });
  const image = await derive(job.role, await sourceFile(job.src), job.focus, faces[job.src.slice(1)]?.faces);
  await writeFile(`${target}.part`, image);
  await rename(`${target}.part`, target);
  made += 1;
});

await writeFile(path.join(options.out, "content.json"), JSON.stringify(content));
await writeFile(path.join(options.out, "reels.json"), JSON.stringify({ stories: reels }));
await writeFile(path.join(options.out, "faces.json"), JSON.stringify(faceInHero));
await removeStale(new Set([...jobs.keys(), ...filmFiles.map((src) => `film/${keyOf(src)}.mp4`)]));
console.log(`Pack ${content.version}: ${content.saints.length} saints, ${content.stories.length} stories, ${jobs.size} images (${made} new), ${filmFiles.length} films in ${((Date.now() - started) / 1000).toFixed(1)} s`);

/** Images are named after their public path, so the app finds a file without a lookup table. */
function keyOf(src: string) {
  return createHash("sha1").update(src).digest("hex").slice(0, 16);
}

/**
 * Where the round face sits inside the portrait, so one can grow into the other without a jump.
 * The focal point comes last: when an editor moves it, the tablet cuts the picture again.
 */
async function locateFace({ src, focus }: KioskImage) {
  const { width, height } = await dimensions(await sourceFile(src));
  const face = mainFace(faces[src.slice(1)]?.faces, width, height, focus);
  const inner = faceBox(face, width, height, focus);
  const outer = heroBox(face, width, height, focus);
  return [(inner.left - outer.left) / outer.width, (inner.top - outer.top) / outer.height, inner.width / outer.width, inner.height / outer.height].map((value) => Math.round(value * 1e4) / 1e4)
    .concat(focus?.x ?? 50, focus?.y ?? 30);
}

async function derive(role: Role, file: string, focus: KioskImage["focus"], found: Face[] | undefined) {
  const source = sharp(file, { failOn: "none" }).rotate();
  const { width, height } = await dimensions(file);
  const size = SIZES[role];

  if (role === "slide") return encode(source.resize({ width: size.width, kernel: "lanczos3" }), size.quality);
  if (role === "cover") {
    return encode(source.resize({ width: SIZES.cover.width, height: SIZES.cover.height, fit: "cover", position: "top" }), size.quality);
  }

  const face = mainFace(found, width, height, focus);
  const box = role === "face" ? faceBox(face, width, height, focus) : heroBox(face, width, height, focus);
  return encode(
    source.extract(box).resize({ width: SIZES[role].width, height: SIZES[role].height, fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 0.7 }),
    size.quality
  );
}

type FaceBox = { x: number; y: number; size: number };

/** The largest face, preferring the one the editors put the focal point on. */
function mainFace(found: Face[] | undefined, width: number, height: number, focus: KioskImage["focus"]): FaceBox | undefined {
  const point = { x: (focus?.x ?? 50) / 100 * width, y: (focus?.y ?? 30) / 100 * height };
  const reach = Math.min(width, height) / 2;
  const weight = ([x, y, w, h]: Face) => {
    const away = Math.hypot(x * width - point.x, y * height - point.y) / reach;
    return w * width * h * height / (1 + away * away);
  };
  const best = [...(found ?? [])].sort((left, right) => weight(right) - weight(left))[0];
  return best && { x: best[0] * width, y: best[1] * height, size: Math.max(best[2] * width, best[3] * height) };
}

/** A square around the face. Without one, the full width around the focal point, so nobody loses their head. */
function faceBox(face: FaceBox | undefined, width: number, height: number, focus: KioskImage["focus"]) {
  const smallest = Math.min(width, height);
  const side = face ? Math.min(face.size * 2.1, smallest) : smallest;
  const x = face?.x ?? (focus?.x ?? 50) / 100 * width;
  const y = face ? face.y + face.size * 0.05 : (focus?.y ?? 30) / 100 * height;
  return clampBox(x - side / 2, y - side / 2, side, side, width, height);
}

/** 4:5, with the face centred a third of the way down so eyes meet the visitor's across every saint. */
function heroBox(face: FaceBox | undefined, width: number, height: number, focus: KioskImage["focus"]) {
  const ratio = SIZES.hero.width / SIZES.hero.height;
  const largest = Math.min(width, height * ratio);
  // Come closer to small faces, but never past the point where the picture turns soft.
  const closest = Math.min(largest, SIZES.hero.width / 2.2);
  const wanted = face ? Math.max(face.size * 3.4, closest) : largest;
  const boxWidth = Math.min(largest, wanted);
  const boxHeight = boxWidth / ratio;
  const x = face?.x ?? (focus?.x ?? 50) / 100 * width;
  const y = face?.y ?? (focus?.y ?? 30) / 100 * height;
  return clampBox(x - boxWidth / 2, y - boxHeight * 0.36, boxWidth, boxHeight, width, height);
}

function clampBox(left: number, top: number, boxWidth: number, boxHeight: number, width: number, height: number) {
  const w = Math.max(1, Math.min(Math.floor(boxWidth), width));
  const h = Math.max(1, Math.min(Math.floor(boxHeight), height));
  return {
    left: Math.round(Math.min(Math.max(left, 0), width - w)),
    top: Math.round(Math.min(Math.max(top, 0), height - h)),
    width: w,
    height: h
  };
}

/** Baseline JPEG: progressive files take two to three times as long to decode on a slow tablet. */
function encode(image: sharp.Sharp, quality: number) {
  return image.flatten({ background: "#efdcbc" }).jpeg({
    quality,
    progressive: false,
    optimiseCoding: true,
    trellisQuantisation: true,
    overshootDeringing: true,
    quantisationTable: 3,
    chromaSubsampling: "4:2:0"
  }).toBuffer();
}

async function dimensions(file: string) {
  const { width = 0, height = 0, orientation = 1 } = await sharp(file, { failOn: "none" }).metadata();
  return orientation >= 5 ? { width: height, height: width } : { width, height };
}

/** Finds every face, then lets the corrections a person made have the last word. */
async function findFaces(srcs: string[]): Promise<FaceReport> {
  const found = await detectFaces(srcs);
  const corrections = JSON.parse(await readFile(path.join(here, "face-corrections.json"), "utf8")) as Record<string, { face: number[] }>;
  for (const [src, { face }] of Object.entries(corrections)) {
    found[src.slice(1)] = { w: 0, h: 0, faces: [[face[0], face[1], face[2], face[3], 1]] };
  }
  return found;
}

/** Uses the face detector built into macOS. Elsewhere the editors' focal points are used. */
async function detectFaces(srcs: string[]): Promise<FaceReport> {
  if (process.platform !== "darwin") return {};
  const tool = path.join(options.cache, "faces");
  const report = path.join(options.cache, "faces.json");
  const known = JSON.parse(await readFile(report, "utf8").catch(() => "{}")) as FaceReport;
  const missing = [...new Set(srcs.map((src) => src.slice(1)))].filter((src) => !known[src]);
  if (missing.length === 0) return known;
  if (!await exists(tool)) await run("swiftc", ["-O", path.join(here, "faces.swift"), "-o", tool]);
  const found = await new Promise<string>((resolve, reject) => {
    const child = execFile(tool, [path.join(options.cache, "files")], { maxBuffer: 64 * 1024 * 1024 }, (error, stdout) => error ? reject(error) : resolve(stdout));
    child.stdin!.end(missing.join("\n"));
  });
  const all = { ...known, ...JSON.parse(found) as FaceReport };
  await writeFile(report, JSON.stringify(all));
  return all;
}

async function sourceFile(src: string) {
  if (!/^\/(media|films|art\/films)\//.test(src) || src.includes("..")) throw new Error(`Unexpected path: ${src}`);
  // The website keeps its own films and stills in the repository.
  if (!src.startsWith("/media/")) return path.join(web, "public", src);
  const file = path.join(options.cache, "files", src);
  if (await exists(file)) return file;
  const response = await fetch(options.site + encodeURI(src));
  if (!response.ok) throw new Error(`${src} answered ${response.status}`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.part`, Buffer.from(await response.arrayBuffer()));
  await rename(`${file}.part`, file);
  return file;
}

async function fetchContent(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return await response.json() as KioskContent;
}

async function removeStale(wanted: Set<string>) {
  for (const role of [...Object.keys(SIZES), "film"]) {
    for (const file of await readdir(path.join(options.out, role)).catch(() => [])) {
      if (!wanted.has(`${role}/${file}`)) await rm(path.join(options.out, role, file));
    }
  }
}

function exists(file: string) {
  return access(file).then(() => true, () => false);
}
