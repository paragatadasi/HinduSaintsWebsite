import { fill, inSteps, place, SOFT, type Way } from "@/components/landscape/way-in";
import { between } from "@/lib/design/landscape";
import { calm, glide, LIGHT, midway, nightOver, opened, part, soft, starsFor, waveOf, type Box, type Spot } from "@/lib/design/way-in";
import styles from "./arrival.module.css";
import { SUN as PAINTED } from "./scene";

/** Milliseconds since the first movement. The picture has grown, the sun has arrived, and at last the sea. */
const GROWN = 1000;
const SUN = 1080;
/** Until now the sun of a door goes along with the one that is printed there, and nobody sees two. So much later it has its own size. */
const PRINTED = 200;
const SHRINKS = 400;
const SEA = 3300;
/** The first ring leaves the sun, and comes by the last star so much later. A portrait opens in this time. */
const DAWN = 950;
const PASSES = 1650;
const OPENS = 1000;
/** So many rings follow each other, this far apart. */
const RINGS = 8;
const APART = 150;
/** Nobody waits longer than this for a portrait that is late. */
const LATE = 4000;
/** What is seen a moment longer, once everybody is there. */
const REST = 350;

/** The disc of the sun in its picture (light.module.css). */
const DISC = 0.91;
/** The sun and the sea in the print of the door, as parts of the arch: how high they lie, and how wide the sea is for its height. */
const DOOR = { sun: { x: 0.49, y: 0.41, wide: 0.42 }, sea: { far: 0.66, near: 0.72, part: 0.1, wide: 2.5 } };

const middleOf = ({ x, y, width, height }: Box): Spot => ({ x: x + width / 2, y: y + height / 2 });
const roundOf = ({ x, y }: Spot, wide: number): Box => ({ x: x - wide / 2, y: y - wide / 2, width: wide, height: wide });
const apart = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);
const nearest = <One>(all: One[], far: (one: One) => number) => all.reduce((best, one) => (far(one) < far(best) ? one : best));

/**
 * The way into the Constellation. The night and the two layers of the sea are the same in the print and on the page, so they
 * only move and never change. The red sun rises and becomes the sun of a life, and rings of light go out from it. Where the
 * first of them passes, the stars and their threads are lit, and a portrait opens out of a point of light, in rings of its own.
 * The innermost of those becomes its frame.
 */
export function enterSky(way: Way, page: HTMLElement) {
  const { width, height, start, local, boxOf, run, onPage, follow, at } = way;
  const one = <Found extends Element = HTMLElement>(name: string, within: ParentNode = page) => within.querySelector<Found>(name)!;
  const world = one("[data-world]"), sky = local(world), top = Math.max(0, sky.y), room = { x: 0, y: top, width, height: Math.min(height, sky.y + sky.height) - top };
  const threads = one<SVGElement>("[data-threads]"), stars = local(threads.firstElementChild!);
  const places = [...page.querySelectorAll<HTMLElement>("[data-step]")], discOf = (life: HTMLElement) => local(one("[data-disc]", life));

  // The sun rises to be the one in the middle, or the one that is closest to it.
  const suns = places.filter((life) => life.hasAttribute("data-sun")), heart = nearest(suns, (life) => apart(middleOf(discOf(life)), middleOf(stars)));
  const S = middleOf(discOf(heart)), wide = local(one("[data-light]", heart)).width * DISC;
  const lights = [...page.querySelectorAll<HTMLElement>("[data-water=light]:not([data-gone])")], below = ({ x }: Spot) => nearest(lights, (light) => Math.abs(middleOf(local(light)).x - x));

  const { stage, words } = way.takeApart(), print = (name: string) => one(name, stage!);
  way.letGo(words);
  const swells = way.grow(room, GROWN, { duration: 0.24 * GROWN, delay: 0.09 * GROWN });
  way.frame.classList.add(styles.deep);

  // ---------------------------------------------------------------- the night and the sea

  const dark = one("[data-dark]", world), night = way.piece(stage ? print("[data-dark]") : (dark.cloneNode(true) as HTMLElement)), [over, under] = [nightOver(start), nightOver(local(dark))];
  way.picture.before(night);
  follow(night, (time) => midway(over, under, soft(time / GROWN)), GROWN);

  // The sun lies behind the sea, and arrives before it does.
  const orb = stage && print("[data-orb]"), goal = roundOf(S, wide);
  const sunAt = (time: number) => {
    if (orb) return midway(boxOf(orb), goal, soft(time / SUN));
    const { x, y, width: across, height: high } = swells(time);
    const away = soft(part(time, PRINTED, SUN)), spot = { x: between(x + DOOR.sun.x * across, S.x, away), y: between(y + DOOR.sun.y * high, S.y, away) };
    return roundOf(spot, between(DOOR.sun.wide * across, wide, calm(part(time, PRINTED, PRINTED + SHRINKS))));
  };
  const sun = way.piece(), red = Object.assign(new Image(), { src: PAINTED, alt: "", decoding: "sync", className: styles.sun });
  sun.append(red);
  if (orb) {
    // The sun of the print lies over the one of the page, until that is there.
    fill(sun, orb);
    red.decode().then(() => run(orb, [{ opacity: 1 }, { opacity: 0 }], { duration: 240 }), () => undefined);
  }
  follow(sun, sunAt, SUN);
  run(sun, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: SUN, easing: "ease-in-out" });

  /** The same movement over the print and on the page, so nobody can see when the one gives way to the other. */
  const together = (copy: HTMLElement, own: HTMLElement, path: (time: number) => Box, lasts: number) => {
    follow(copy, path, lasts);
    follow(own, path, lasts, onPage);
    at(GROWN, () => {
      const picture = own.querySelector("img"), give = () => copy.remove();
      if (!picture || picture.complete) give();
      else picture.decode().then(give, give);
    });
  };
  const swell: Animation[] = [];
  const goes = (name: "far" | "near") => {
    const own = one(`[data-water=${name}]`), end = local(own), painted = stage && print(`[data-land$="sea-${name}.webp"]`), copy = way.piece(painted ?? (one("img", own).cloneNode() as HTMLElement));
    if (painted) {
      const from = boxOf(painted);
      // It swells as it did on Home, until it lies as it does here.
      run(one("img", painted), [{}, { transform: "none" }], { duration: 0.95 * GROWN, easing: SOFT });
      together(copy, own, (time) => midway(from, end, glide(time / SEA)), SEA);
    } else {
      // From a door it first grows with the frame, a little higher than it will lie.
      const { sea } = DOOR, long = sea.wide * start.height, from = { x: start.x + (start.width - long) / 2, y: start.y + sea[name] * start.height - sea.part * long, width: long, height: (long * end.height) / end.width };
      const high = { x: end.x - 0.03 * end.width, y: end.y - (name === "near" ? 0.3 : 0.36) * end.height, width: 1.06 * end.width, height: 1.06 * end.height };
      together(copy, own, (time) => midway(midway(from, high, soft(time / GROWN)), end, glide(time / SEA)), SEA);
    }
    swell.push(...own.getAnimations({ subtree: true }).filter((movement) => movement instanceof CSSAnimation));
  };
  goes("far");
  // Below the sun its light goes along on the water, from where the print has it.
  const own = below(S), end = local(own), copy = way.piece(own.cloneNode(true) as HTMLElement);
  const shines = stage ? boxOf(print("[data-shine]")) : { x: S.x - 0.3 * end.width, y: start.y + start.height - 0.5 * end.height, width: 0.6 * end.width, height: 0.6 * end.height };
  together(copy, own, (time) => midway(shines, end, soft(time / SUN)), SUN);
  run(copy, [{ opacity: 0 }, { opacity: 1 }], { duration: stage ? 260 : 520 });
  goes("near");
  // On the page the sea begins to swell when it is alone.
  for (const movement of swell) {
    movement.pause();
    movement.currentTime = 0;
  }
  const goOn = () => swell.forEach((movement) => movement.play());
  at(GROWN, goOn);
  way.finally(goOn);

  if (stage) {
    for (const leaves of stage.querySelectorAll<HTMLElement>("[data-land]")) {
      const from = boxOf(leaves), up = { x: from.x + 0.1 * width, y: from.y - 0.95 * from.height, width: 1.1 * from.width, height: 1.1 * from.height };
      follow(way.piece(leaves), (time) => midway(from, up, soft(time / (0.95 * GROWN))), 0.95 * GROWN);
    }
    // The ground of the frame has the same colour.
    for (const colour of stage.querySelectorAll("[data-sky]")) colour.remove();
    for (const [name, duration, delay] of [["cuts", 620, 240], ["stars", 620, 240], ["thread", 420, 0], ["shine", 260, 0]] as const) run(print(`[data-${name}]`), [{}, { opacity: 0 }], { duration, delay, easing: "ease-in-out" });
  }
  // Where words follow below the sea, it ends in the night.
  const { y: from, height: high } = local(one("[data-view]")), foot = from + high;
  if (foot < height - 1 && foot < sky.y + sky.height - 1) {
    const shade = way.piece();
    shade.classList.add(styles.shade);
    place(shade, { x: 0, y: foot, width, height: height - foot });
    run(shade, [{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: GROWN - 540, easing: "ease-in-out" });
    at(GROWN, () => shade.remove());
  }
  at(GROWN, () => {
    way.frame.classList.remove(styles.deep);
    night.remove();
    way.picture.remove();
  });

  // ---------------------------------------------------------------- light goes out from the sun

  const R = wide / 2, corners = [stars.x, stars.x + stars.width].flatMap((x) => [stars.y, stars.y + stars.height].map((y) => ({ x, y })));
  const reach = Math.max(...corners.map((corner) => apart(corner, S))), wave = waveOf({ from: R, to: reach, begins: DAWN, lasts: PASSES });
  /** As wide as the ring of light around it, at every moment. */
  const opening = inSteps(0, 1, (time) => ({ transform: `scale(${opened(time).toFixed(4)})` }), 0.05);

  const inSight = places.filter((life) => life !== heart).map((life) => {
    const disc = discOf(life), spot = middleOf(disc);
    return { life, spot, r: disc.width / 2, at: wave.passes(apart(spot, S)) };
  }).filter(({ spot, r }) => spot.y < height + r);
  const guides = starsFor(inSight.map(({ spot }) => spot), stage ? [...stage.querySelectorAll("[data-star]")].map((star) => middleOf(boxOf(star))).filter((star) => star.x > start.x && star.x < start.x + start.width) : []);
  const faces = inSight.map(({ life, spot, r, at: when }) => {
    const runs = [
      onPage(life, [{ opacity: 0 }, {}], { duration: 150, delay: when }),
      onPage(one("[data-disc]", life), opening, { duration: OPENS, delay: when }),
      onPage(one("[data-name]", life), [{ opacity: 0 }, {}], { duration: 520, delay: when + 0.55 * OPENS, easing: "ease-out" }),
      ...(life.hasAttribute("data-sun") ? [onPage(below(spot), [{ opacity: 0 }, {}], { duration: 520, delay: when + 0.3 * OPENS, easing: "ease-out" })] : [])
    ];
    return { spot, r, at: when, planned: when, star: guides.get(spot), runs, portrait: life.querySelector("img") };
  });

  // The first life opens in the sun itself, once that has come to rest.
  onPage(heart, [{ opacity: 0 }, { opacity: 0 }], { duration: SUN });
  const portrait = one("[data-disc]", heart).lastElementChild!, first = [
    onPage(portrait, [{ opacity: 0 }, {}], { duration: 160, delay: SUN + 60 }),
    onPage(portrait, opening, { duration: 900, delay: SUN + 60 }),
    onPage(one("[data-name]", heart), [{ opacity: 0 }, {}], { duration: 500, delay: SUN + 520, easing: "ease-out" })
  ];
  const waiting = [...faces, { at: SUN + 60, planned: SUN + 60, runs: first, portrait: heart.querySelector("img") }];

  const { x: left, y: upper } = local(threads);
  onPage(threads, inSteps(DAWN, DAWN + PASSES, (time) => ({ clipPath: `circle(${wave.reach(time).toFixed(1)}px at ${(S.x - left).toFixed(1)}px ${(S.y - upper).toFixed(1)}px)` })), { duration: PASSES, delay: DAWN });

  for (const word of one("[data-bar]").children) onPage(word, [{ opacity: 0 }, {}], { duration: 520, delay: 0.7 * GROWN, easing: "ease-out" });
  for (const text of page.querySelectorAll("[data-late]")) onPage(text, [{ opacity: 0 }, {}], { duration: 650, delay: 1.7 * GROWN, easing: "ease-out" });

  // All the rings are drawn on one sheet, so every line keeps its breadth however wide the ring is.
  const sheet = document.createElement("canvas"), fine = Math.min(2, devicePixelRatio), pen = sheet.getContext("2d")!;
  sheet.className = styles.rings;
  [sheet.width, sheet.height] = [Math.round(width * fine), Math.round(height * fine)];
  way.over.append(sheet);
  pen.scale(fine, fine);
  // The light stays within the sky.
  pen.beginPath();
  pen.rect(0, room.y, width, room.height);
  pen.clip();
  [pen.strokeStyle, pen.fillStyle] = [LIGHT.ring, LIGHT.star];
  const ring = ({ x, y }: Spot, r: number, line: number, light: number) => {
    if (r < 0.5 || light < 0.01) return;
    pen.globalAlpha = Math.min(1, light);
    pen.lineWidth = line;
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.stroke();
  };
  const point = ({ x, y }: Spot, r: number, light: number) => {
    pen.globalAlpha = light;
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.fill();
  };

  void way.begin((time) => {
    // A portrait that is not there yet opens a little later. An empty ring would be a promise.
    for (const face of waiting) {
      if (time < face.at || !face.portrait || face.portrait.complete || time - face.planned > LATE) continue;
      face.at = time + 16;
      way.delay(face.runs, face.at - face.planned);
    }
    pen.clearRect(0, 0, width, height);
    // The rings leave the sun one after another. Each thins out as it widens.
    const centre = middleOf(sunAt(time));
    for (let index = 0; index < RINGS; index += 1) {
      const r = wave.reach(time - index * APART), along = (r - R) / (reach - R);
      if (r <= R) continue;
      const light = (index ? 0.7 - 0.06 * index : 0.95) * Math.min(1, 16 * along) * (1 - along ** 1.7);
      ring(centre, r, index ? 1.3 : 1.8, light);
      ring(centre, r - 5, 11, 0.09 * light);
    }
    for (const { spot, r, at: when, star } of faces) {
      const open = part(time, when, when + OPENS);
      if (open <= 0) {
        // Until then somebody is a point of light. A star of the print is on its way to them.
        const lit = star ? 1 : part(time, when - 420, when - 60), gone = star ? calm(part(time, 0.06 * GROWN, when)) : 1, here = star ? { x: between(star.x, spot.x, gone), y: between(star.y, spot.y, gone) } : spot;
        if (lit <= 0) continue;
        point(here, star ? 7.8 : 6.8, 0.16 * lit);
        point(here, (star ? 2.5 : 2.2) * lit, lit);
        continue;
      }
      // Then they open. The first ring stays as the frame, and three go on outwards.
      ring(spot, r * opened(open) + 0.75, 1.5, 1 - part(open, 0.86, 1));
      for (const [begins, far] of [[0.06, 1.55], [0.2, 2.05], [0.34, 2.5]]) {
        const gone = part(open, begins, 1);
        ring(spot, r * between(0.15, far, 1 - (1 - gone) ** 3), 1.2, 0.85 * Math.min(1, 6 * gone) * (1 - gone) ** 1.2);
      }
      if (open < 0.3) point(spot, 2.4 * (1 + 5 * open), 1 - open / 0.3);
    }
    return time > REST + Math.max(SEA, DAWN + PASSES + RINGS * APART, ...waiting.map((face) => face.at + OPENS));
  });
}
