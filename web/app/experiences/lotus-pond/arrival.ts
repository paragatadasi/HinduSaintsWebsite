import { fill, inSteps, place, REST, SOFT, type Way } from "@/components/landscape/way-in";
import type { Files } from "@/components/pictures/picture";
import { bloom } from "@/components/water/bloom";
import { letFall } from "@/components/water/ripples";
import { PRINT, type Print } from "@/components/water/scene";
import { between, mix, SKY_COLOURS } from "@/lib/design/landscape";
import { FULL, GOLD, HEART, heartOf, petalsFor, PLACE, SEEDS, SHEET, swellOf } from "@/lib/design/petals";
import { calm, cameraOver, midway, NEAR, nearOf, part, soft, type Box, type Spot } from "@/lib/design/way-in";
import styles from "./arrival.module.css";

/** Milliseconds since the first movement: the picture has grown, the pond begins to show below the flower and spreads, and all of it is over. */
const GROWN = 1120;
const OPEN = 1240;
const SPREADS = 1500;
const OVER = 4300;
/** The gold of the painted lotus is gone, and the seeds of the full flower come and go. */
const GOLDEN = 800;
const SEEDED = { from: 560, to: 2300 };
/** Between two of these moments a petal goes straight on. */
const STEP = 34;

/** The camera goes close to the print. So that is laid out larger than it is at first, but never wider than this. */
const FINER = 1.5;
const WIDEST = 2600;
/** How far down its picture the water of the print begins. */
const EDGE = 0.181;
/** The lotus of the print is a drawing of 1254 × 1254. Its blossom lies in it 260 down. */
const DRAWN = 1254;
const DOWN = 260;
const BLOSSOM = { width: 1000, height: 690 };
/** The picture of the door, as parts of the arch: where its water begins, the heart of its lotus, and how wide that is. */
const DOOR = { shore: 0.425, x: 0.66, y: 0.73, wide: 0.565 };
/** So much of the pond is painted once more around it. */
const AROUND = 0.26;
/** The light that goes out over the water: so many rings, this far apart. */
const RINGS = 4;
const APART = 300;

const layer = (className: string, parent: HTMLElement) => {
  const element = document.createElement("span");
  element.className = className;
  parent.append(element);
  return element;
};
/** A picture that is drawn together with whatever lies around it, not a moment later. */
const drawn = ({ src, srcSet = "", sizes = "" }: Files) => Object.assign(new Image(), { alt: "", decoding: "sync", sizes, srcset: srcSet, src });
const px = (value: number) => `${value.toFixed(2)}px`;

/**
 * The way into the Lotus Pond. One camera goes from the print down to the water, nearer and nearer, until the page stands still.
 * The lotus of the print lets go of its stem and opens until it is seen from above. Then every petal goes its own way to one
 * lotus of the pond, comes down upright on the water as a bud, and opens.
 */
export const enterPond = (files: Record<Print, Files>) => (way: Way, page: HTMLElement) => {
  const { width, height, start, local, boxOf, run, onPage, at } = way;
  const one = (name: string) => page.querySelector<HTMLElement>(name)!, all = (name: string) => [...page.querySelectorAll<HTMLElement>(name)];
  // These lotuses come up out of their petals. They must lie still while they are measured, too.
  one("[data-lilies] ul").dataset.sown = "";
  const isSmall = width < 720, lilies = one("[data-lilies]"), pond = local(page), floor = local(lilies);
  const middle: Spot = { x: width / 2, y: floor.y + floor.height / 2 }, measure = Math.min(width * (isSmall ? 0.92 : 0.62), 0.8 * height);
  const { stage, words } = way.takeApart(), printed = (name: string) => [...(stage?.querySelectorAll<HTMLElement>(name) ?? [])];
  const said = words.find((word) => word.tagName === "H3");
  way.letGo(words.filter((word) => word !== said));
  way.grow({ x: 0, y: 0, width, height }, GROWN, { duration: 0.17 * GROWN, delay: 0.03 * GROWN });

  // ---------------------------------------------------------------- the land of the print

  const sky = way.piece();
  if (stage) sky.append(...printed("[data-sky]"));
  else {
    const day = layer(styles.sky, sky);
    fill(sky, day);
    for (const [name, ink] of [["--above", 0], ["--below", 1]] as const) day.style.setProperty(name, mix(SKY_COLOURS, 1, ink));
  }
  way.picture.before(sky);
  way.follow(sky, (time) => midway(start, { x: 0, y: 0, width, height }, soft(time / GROWN)), GROWN);
  // What stands in that sky stays behind.
  if (stage) run(way.picture, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-in-out" });

  const inPrint = (name: Print) => printed(`[data-land="${PRINT[name].src}"]`)[0];
  /** From a door the land lies behind its picture, and first grows to where the window of Home would have it. */
  const behind = (above: number): Box => {
    const wide = 2.5 * start.height;
    return { x: start.x + (start.width - wide) / 2, y: start.y + DOOR.shore * start.height - above * wide, width: wide, height: wide / 3 };
  };
  const water = stage ? boxOf(inPrint("water")) : behind(EDGE / 3), big = Math.max(1.2 * width, 1.29 * height);
  const camera = cameraOver({ water, edge: EDGE, home: stage ? undefined : { x: (width - big) / 2, y: 0.72 * height - (big / 3) * EDGE, width: big, height: big / 3 }, grown: GROWN, middle, leaves: FULL, above: 0.04 * height });
  const finer = Math.max(1, Math.min(FINER, WIDEST / water.width)), land = place(way.piece(), { x: 0, y: 0, width: 0, height: 0 });
  /** Lays something into the land that the camera sees. */
  const lay = ({ x, y, width: across, height: high }: Box, thing: HTMLElement) => {
    const holder = place(layer(styles.part, land), { x: x * finer, y: y * finer, width: across * finer, height: high * finer }), { opacity } = thing.style;
    fill(holder, thing);
    if (opacity) thing.style.opacity = opacity;
    return holder;
  };
  for (const orb of printed("[data-orb]")) lay(boxOf(orb), orb);
  lay(stage ? boxOf(inPrint("far")) : behind(0.29), stage ? inPrint("far") : drawn(files.far));
  const near = stage ? inPrint("water") : drawn(files.water), below = near.cloneNode(true) as HTMLElement;
  lay(water, near);
  // The water goes on below its picture.
  lay({ ...water, y: water.y + water.height - 1 }, below).style.transform = "scaleY(-1)";
  for (const shine of printed("[data-shine]")) run(lay(boxOf(shine), shine), [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-in-out" });
  land.style.transformOrigin = "0 0";
  run(land, inSteps(0, NEAR, (time) => {
    const { x, y, scale } = camera(time);
    return { transform: `translate3d(${px(x)}, ${px(y)}, 0) scale(${(scale / finer).toFixed(5)})` };
  }), { duration: NEAR });

  // ---------------------------------------------------------------- its lotus

  let blossom = { x: start.x + DOOR.x * start.width, y: start.y + DOOR.y * start.height, unit: (DOOR.wide * start.width) / BLOSSOM.width, leans: 0 };
  /** The blossom is laid out as large as it will be when the flower is full. */
  const unit = (1.08 * measure) / DRAWN, lotus = printed("[data-land]")[0], whole = lotus?.querySelector("img");
  if (lotus && whole) {
    const { x, y, width: wide } = boxOf(lotus), sways = new DOMMatrix(whole.style.transform || "none"), own = wide / DRAWN;
    // It floats a little, around its own middle.
    const heart = sways.transformPoint({ x: (HEART.x - DRAWN / 2) * own, y: (HEART.y + DOWN - DRAWN / 2) * own });
    blossom = { x: x + wide / 2 + heart.x, y: y + wide / 2 + heart.y, unit: own, leans: (Math.atan2(sways.b, sways.a) * 180) / Math.PI };
  }
  const scene = { width, height, blossom, middle, settles: isSmall ? 1330 : 1560, measure, near: nearOf }, heartAt = heartOf(scene), swell = swellOf(scene, 0.3 * unit);
  const paper = layer(styles.paper, way.over);

  if (lotus && whole) {
    // Everything below the blossom sinks out of sight. The print stays before it until its two parts are drawn, so there is always a lotus.
    const box = boxOf(lotus), stem = place(way.piece(lotus), box), parts = [drawn(files.stem), drawn(files.blossom)], [low, high] = parts, flower = way.piece(high);
    Object.assign(low.style, { position: "absolute", inset: "0", width: "100%", height: "100%", transform: whole.style.transform, animation: "none" });
    whole.before(low);
    whole.style.position = "relative";
    void Promise.allSettled(parts.map((image) => image.decode())).then(() => requestAnimationFrame(() => requestAnimationFrame(() => whole.remove())));
    stem.style.transformOrigin = "0 0";
    run(stem, [{ transform: "none" }, { transform: `translate(${px(-0.1 * box.width)}, ${px(Math.max(height, box.y) + 0.16 * measure - box.y)}) scale(1.45)` }], { duration: GROWN, easing: "cubic-bezier(0.45, 0, 0.7, 0.6)" });
    // The blossom gives way at once to its own petals, which lie exactly on it.
    place(flower, { x: -HEART.x * unit, y: -HEART.y * unit, width: BLOSSOM.width * unit, height: BLOSSOM.height * unit }).style.transformOrigin = `${px(HEART.x * unit)} ${px(HEART.y * unit)}`;
    run(flower, inSteps(0, 320, (time) => {
      const { x, y } = heartAt(time);
      return { transform: `translate3d(${px(x)}, ${px(y)}, 0) rotate(${blossom.leans.toFixed(2)}deg) scale(${(swell(time) / unit).toFixed(5)})` };
    }), { duration: 320 });
    run(flower, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, delay: 90, easing: "ease-in-out" });
  }

  /** One place of the painted sheet. */
  const cellOf = (index: number, parent: HTMLElement) => {
    const cell = layer(styles.cell, parent), sheet = drawn(files.petals);
    Object.assign(sheet.style, { width: `${100 * SHEET.across}%`, height: `${100 * SHEET.down}%`, left: `${-100 * (index % SHEET.across)}%`, top: `${-100 * Math.floor(index / SHEET.across)}%` });
    cell.append(sheet);
    return cell;
  };

  // The gold of its heart, and the seeds of the full flower.
  const gold = place(layer(styles.petal, paper), { x: -GOLD.x * unit, y: -GOLD.y * unit, width: PLACE.width * unit, height: PLACE.height * unit });
  Object.assign(gold.style, { zIndex: "12", transformOrigin: `${px(GOLD.x * unit)} ${px(GOLD.y * unit)}` });
  cellOf(SHEET.gold, gold);
  run(gold, inSteps(0, GOLDEN, (time) => {
    const { x, y } = heartAt(time);
    return { transform: `translate3d(${px(x)}, ${px(y)}, 0) rotate(${(blossom.leans + 60 * calm(time / FULL)).toFixed(2)}deg) scale(${(swell(time) / unit).toFixed(5)})` };
  }), { duration: GOLDEN });
  run(gold, [{ opacity: 0 }, { opacity: 1, offset: 0.11 }, { opacity: 1, offset: 0.45, easing: "ease-in-out" }, { opacity: 0 }], { duration: 730 });
  const seeds = layer(styles.seeds, paper), wide = 0.17 * measure;
  place(seeds, { x: -wide / 2, y: -wide / 2, width: wide, height: wide }).innerHTML = SEEDS;
  run(seeds, inSteps(SEEDED.from, SEEDED.to, (time) => {
    const { x, y } = heartAt(time), gone = part(time, SEEDED.from, SEEDED.to), size = 0.35 + 0.75 * Math.sin(Math.PI * Math.min(1, 1.05 * gone) ** 0.8);
    return { transform: `translate3d(${px(x)}, ${px(y)}, 0) rotate(${(150 * gone).toFixed(2)}deg) scale(${size.toFixed(4)})`, opacity: Math.min(part(gone, 0, 0.3), 1 - part(gone, 0.5, 0.92)) };
  }), { duration: SEEDED.to - SEEDED.from, delay: SEEDED.from });

  // ---------------------------------------------------------------- a petal for each saint

  const lotuses = all("[data-form]").map((lies) => {
    const { x, y, width: across, height: high } = local(lies), pale = lies.dataset.hue === "white";
    // The foot of a bud is where its petal comes down.
    return { lies, x: x + across / 2, y: y + high * (pale ? 0.8 : 0.91), wide: across, pale };
  });
  for (const { of, painted, layer: order, lands, at: poseAt } of petalsFor(lotuses, scene)) {
    const { long } = poseAt(FULL), size = { width: (long * PLACE.width) / PLACE.long, height: (long * PLACE.height) / PLACE.long };
    const petal = place(layer(styles.petal, paper), { x: -size.width / 2, y: (-size.height * PLACE.foot) / PLACE.height, ...size }), gone = lands + 220;
    petal.style.zIndex = String(order);
    cellOf(painted, petal);
    run(petal, inSteps(0, lands + 260, (time) => {
      const { x, y, leans, long: now, slim, flat, side } = poseAt(time), scale = now / long;
      return { transform: `translate3d(${px(x)}, ${px(y)}, 0) rotate(${leans.toFixed(2)}deg) perspective(${px(1.5 * measure)}) rotateY(${side.toFixed(2)}deg) scale(${(scale * slim).toFixed(4)}, ${(scale * flat).toFixed(4)})` };
    }, STEP), { duration: lands + 260 });
    run(petal, [{ opacity: 0 }, { opacity: 1, offset: 80 / gone }, { opacity: 1, offset: (lands - 40) / gone, easing: "ease-in-out" }, { opacity: 0 }], { duration: gone });
    // On its way to a white lotus it grows light.
    if (of.pale) run(cellOf(SHEET.pale + painted, petal), [{ opacity: 0 }, { opacity: 1 }], { duration: 0.6 * (lands - FULL), delay: FULL + 60, easing: "ease-in-out" });
    bloom(of.lies, page, lands - 30, onPage);
    at(lands - 110, () => {
      const much = nearOf(lands - 110);
      letFall(page, { x: between(middle.x, of.x, much) - pond.x, y: between(middle.y, of.y, much) - pond.y, size: 0.5 + of.wide / 170 });
    });
  }

  // ---------------------------------------------------------------- the page draws nearer with the same camera

  const painting = one("[data-painting]"), sides = [...painting.children].filter((side) => side.getClientRects().length), around = layer(styles.around, painting);
  place(around, { x: -AROUND * pond.width, y: -AROUND * pond.height, width: (1 + 2 * AROUND) * pond.width, height: (1 + 2 * AROUND) * pond.height });
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    if (!x && !y) continue;
    const tile = place(layer(styles.tile, around), { x: (AROUND + x) * pond.width, y: (AROUND + y) * pond.height, width: pond.width, height: pond.height });
    tile.style.transform = `scale(${x ? -1 : 1}, ${y ? -1 : 1})`;
    tile.append(...sides.map((side) => side.cloneNode(true)));
  }
  painting.prepend(around);
  const closer = (element: HTMLElement, { x, y, width: across, height: high }: Box) => onPage(element, inSteps(0, NEAR, (time) => {
    const much = nearOf(time);
    return { transform: `translate(${px((middle.x - x - across / 2) * (1 - much))}, ${px((middle.y - y - high / 2) * (1 - much))}) scale(${much.toFixed(5)})` };
  }), { duration: NEAR });
  const leave = () => around.remove();
  closer(painting, pond).finished.then(leave, leave);
  closer(lilies, floor);

  // It shows below the flower and spreads from there, and light goes out with it.
  const reach = Math.hypot(middle.x, Math.max(middle.y, height - middle.y)) + 30;
  way.frame.style.setProperty("--middle-x", px(middle.x));
  way.frame.style.setProperty("--middle-y", px(middle.y));
  run(way.frame, [{ "--opening": "0px" }, { "--opening": px(reach + 90) }], { duration: SPREADS, delay: OPEN, easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)" });
  at(OPEN, () => way.frame.classList.add(styles.opens));
  at(OPEN + SPREADS, () => way.frame.remove());
  for (let index = 0; index < RINGS; index += 1) {
    const small = reach / 3, ring = place(layer(styles.ring, way.over), { x: middle.x - small, y: middle.y - small, width: 2 * small, height: 2 * small });
    paper.before(ring);
    run(ring, [{ transform: "scale(0)", opacity: 0 }, { opacity: 0.9, offset: 0.18 }, { transform: "scale(3)", opacity: 0 }], { duration: 1900, delay: OPEN - 40 + index * APART, easing: "cubic-bezier(0.25, 0.4, 0.6, 1)" });
  }
  for (const [when, size] of [[OPEN + 60, 2], [OPEN + 480, 3.4]]) at(when, () => letFall(page, { x: middle.x - pond.x, y: middle.y - pond.y, size }));
  all("[data-leaf]").forEach((leaf, index) => onPage(leaf, [{ opacity: 0, scale: "0.55" }, {}], { duration: 1200, delay: OPEN + index * 80, easing: REST }));

  // ---------------------------------------------------------------- the words

  onPage(one("[data-line]"), [{ opacity: 0 }, {}], { duration: 800, delay: 1900 });
  onPage(one("[data-call]"), [{ opacity: 0 }, {}], { duration: 900, delay: 2300 });
  // The title of the print walks to its place here. A copy of it goes over the picture, and the one of the page waits below.
  const title = one("h1"), goal = local(title), look = getComputedStyle(title), walks = place(layer(styles.title, way.over), goal);
  walks.append(...[...title.childNodes].map((node) => node.cloneNode(true)));
  for (const name of ["font", "color", "letterSpacing", "textShadow"] as const) walks.style[name] = look[name];
  title.style.opacity = "0";
  way.finally(() => title.style.removeProperty("opacity"));
  if (said) {
    const from = local(said), { fontSize, letterSpacing } = getComputedStyle(said), larger = Number.parseFloat(fontSize) / Number.parseFloat(look.fontSize);
    said.style.visibility = "hidden";
    walks.style.transformOrigin = "0 50%";
    run(walks, [{ transform: `translate(${px(from.x - goal.x)}, ${px(from.y + from.height / 2 - goal.y - goal.height / 2)}) scale(${larger.toFixed(4)})`, letterSpacing: px(Number.parseFloat(letterSpacing) / larger) }, { transform: "none", letterSpacing: look.letterSpacing }], { duration: 1.05 * GROWN, easing: SOFT });
  } else run(walks, [{ opacity: 0, transform: "translateY(0.25em)" }, { opacity: 1, transform: "none" }], { duration: 620, delay: 0.7 * GROWN, easing: REST });

  void way.begin((time) => time > OVER);
};
