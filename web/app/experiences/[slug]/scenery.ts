import { clothOf, flutter } from "@/components/landscape/flutter";
import { between, ease, GUESTS, orbIn, poseIn, sceneAt, type Pose, type View } from "@/lib/design/landscape";
import { overTwin, placed, scenesOf, sunAt, sunOfGate, type Cut, type Disc, type Part, type Scene, type WalkView } from "@/lib/design/pilgrimages";

/** The picture a page grows out of: its window, and where that stands on the stage, from the left side and from the ground. */
export type Origin = { view: View; x: number; y: number };

/** One moment of the walk, as the scenery shows it. */
export type Shown = {
  at: number;
  risen: Record<number, number>;
  /** How far the first sun has made room for the words, from 0 to 1. */
  open?: number;
  /** Where the pointer is, from −0.5 to 0.5. What is near follows it more than what is far. */
  lean?: number;
  /** While the page grows: out of what, and how far it is. */
  origin?: Origin;
  grown?: number;
};

type Piece = { element: HTMLElement; layer: Cut; pose: Pose; start?: Pose; fits: boolean; changes?: boolean };
type Drawn = { index: number; part: Part; scene: Scene; element: HTMLElement; pieces: Piece[]; sun: HTMLElement; figure: HTMLElement | null; widest: number };

/** How long somebody waits for the pictures of a far place before the walk opens again. */
const PATIENCE = 1000;

/**
 * Draws the painted land of a walk, one moment after the other. All measuring happens in `fit`. After that only `transform` and
 * `opacity` change, and only where something moves, so a phone has almost nothing to do for a frame.
 */
export function sceneryOf(world: HTMLElement, slug: string) {
  const scenes = scenesOf(slug), end = scenes.length - 1, temple = slug === "ashtavinayak";
  const skies = [...world.querySelectorAll<HTMLElement>("[data-sky]")], stars = world.querySelector<HTMLElement>("[data-night]")!, cuts = world.querySelector<HTMLElement>("[data-lines]")!;
  const cloths = new Map<string, ImageBitmap | undefined>(), painted: number[] = [];
  let view: WalkView, sets: Drawn[] = [], origin: Origin | undefined;

  /** What was written last. Nothing is written twice. */
  const written = new WeakMap<HTMLElement, Record<string, string>>();
  function write(element: HTMLElement, property: "transform" | "opacity" | "visibility" | "clipPath", value: string) {
    let known = written.get(element);
    if (!known) written.set(element, known = {});
    if (known[property] === value) return;
    known[property] = value;
    element.style[property] = value;
  }

  /** Finds the scenes that are there, and measures where everything in them stands in this window. */
  function fit(next: WalkView, from?: Origin) {
    view = next;
    origin = from;
    sets = [...world.querySelectorAll<HTMLElement>("[data-scene]")].map((element) => {
      const index = Number(element.dataset.scene), scene = scenes[index], part: Part = index === 0 ? "first" : index === end ? "last" : "place";
      const lands = [...element.querySelectorAll<HTMLElement>("[data-land]")];
      const pieces = lands.map((land): Piece => {
        const layer = scene.layers.find(({ src }) => src === land.dataset.land)!, own = placed(layer, view, part);
        const pose = own ?? over(layer, scene, (one) => placed(one, view, part));
        const start = from && index === 0 ? poseIn(layer, from.view) ?? over(layer, scene, (one) => poseIn(one, from.view)) : undefined;
        land.style.width = `${pose.width}px`;
        land.style.height = pose.height ? `${pose.height}px` : "";
        land.style.zIndex = String(Math.round(layer.depth * 100));
        return { element: land, layer, pose, start, fits: Boolean(own), changes: Boolean(start && !own !== !poseIn(layer, from!.view)) };
      });
      // A sun is laid out as large as it will ever be, and only drawn smaller. So its edge stays sharp.
      const sizes = part === "place" ? [sunAt(slug, view, 0), sunAt(slug, view, 1)] : [sunOfGate(slug, view, part, 0), sunOfGate(slug, view, part, 1), sunAt(slug, view, 0)];
      const widest = Math.max(...sizes.map(({ size }) => size), from ? sunIn(from).size : 0), sun = element.querySelector<HTMLElement>("[data-orb]")!;
      sun.style.width = sun.style.height = `${widest}px`;
      return { index, part, scene, element, pieces, sun, figure: sun.querySelector<HTMLElement>("[data-figure]"), widest };
    });
  }

  /** A drawing made for windows of another shape lies on the one that belongs here, bird upon bird. */
  function over(layer: Cut, { layers }: Scene, pose: (layer: Cut) => Pose | undefined) {
    const twin = layers.find(({ only }) => only && only !== layer.only)!;
    return overTwin(layer, twin, pose(twin)!);
  }

  /** The sun as the pressed picture shows it. */
  function sunIn({ view: from, x, y }: Origin): Disc {
    const guest = GUESTS[slug as keyof typeof GUESTS], sun = orbIn([...(from.arch ? guest.sun : sceneAt(slug as keyof typeof GUESTS).sun)], from);
    return { ...sun, x: sun.x + x, y: sun.y + y };
  }

  /** The two skies take turns: one shows the hour behind, the other the hour ahead. Each is painted only while nobody sees it. */
  function drawSky(at: number) {
    const hour = Math.min(end - 1, Math.floor(at)), part = at - hour;
    for (const place of [hour, hour + 1]) {
      if (painted[place % 2] === place) continue;
      painted[place % 2] = place;
      const [above, below] = scenes[place].sky;
      skies[place % 2].style.setProperty("--above", above);
      skies[place % 2].style.setProperty("--below", below);
    }
    write(skies[1], "opacity", (hour % 2 ? 1 - part : part).toFixed(3));
    const night = between(scenes[hour].stars, scenes[hour + 1].stars, part);
    write(stars, "visibility", night > 0.01 ? "inherit" : "hidden");
    // Each star that twinkles costs a phone something in every frame. So they do it where somebody stays, and only at night.
    stars.toggleAttribute("data-live", night > 0.01 && world.dataset.live !== undefined);
    stars.toggleAttribute("data-still", part > 0.001 && part < 0.999);
    // On a phone the words stand right among the stars.
    if (night > 0.01) write(stars, "opacity", (night * (view.tall ? 0.6 : 1)).toFixed(3));
    write(cuts, "opacity", (0.3 - 0.25 * night).toFixed(3));
  }

  function drawSun({ index, part, sun, figure, widest }: Drawn, d: number, { at, risen, open = 1, lean = 0, grown = 1 }: Shown) {
    let disc: Disc, shown: number, there = Math.abs(d) < 0.75;
    if (part === "place") {
      disc = sunAt(slug, view, risen[index] ?? 0);
      shown = ease(0.12, 0.62, risen[index] ?? 0);
    } else {
      disc = sunOfGate(slug, view, part, part === "first" ? open : 1);
      shown = part === "first" ? open : 1;
      if (origin && grown < 1) {
        const start = sunIn(origin);
        disc = { x: between(start.x, disc.x, grown), y: between(start.y, disc.y, grown), size: between(start.size, disc.size, grown) };
      }
    }
    // The first sun walks along, and is still there at the first stop. In the temples Ganesha comes with it.
    if (index === 0 && at > 0) {
      const goal = sunAt(slug, view, 0);
      disc = { x: between(disc.x, goal.x, at), y: between(disc.y, goal.y, at), size: between(disc.size, goal.size, at) };
      shown = temple ? 1 : 1 - ease(0.1, 0.55, at);
      there = at < 0.98;
    } else if (index === 1 && at <= 1.001) {
      there = at >= 0.98;
      if (temple) shown = 1;
    } else {
      disc = { ...disc, x: disc.x + d * view.width * 0.3, y: disc.y - ease(0.04, 0.62, Math.abs(d)) * 125 * view.unit };
    }
    write(sun, "visibility", there ? "inherit" : "hidden");
    if (!there) return;
    write(sun, "transform", `translate3d(${(disc.x - widest / 2 - lean * 3).toFixed(2)}px, ${(view.height - disc.y - widest / 2).toFixed(2)}px, 0) scale(${(disc.size / widest).toFixed(4)})`);
    if (!figure) return;
    write(figure, "opacity", shown.toFixed(3));
    write(figure, "transform", `translate3d(0, ${((1 - shown) * 22).toFixed(1)}%, 0)`);
  }

  function drawPiece({ element, layer, pose, start, fits, changes }: Piece, d: number, { lean = 0, grown = 1 }: Shown, risen: number) {
    const turns = Boolean(changes && grown < 1), there = fits || turns;
    write(element, "visibility", there ? "inherit" : "hidden");
    // Its upper side is cut off where the window ends. While the window grows, that would be seen.
    if (changes) element.toggleAttribute("data-soft", turns);
    if (!there) return;
    let { left, bottom } = pose, scale = 1;
    if (origin && start && grown < 1) {
      left = between(start.left + origin.x, left, grown);
      bottom = between(start.bottom + origin.y, bottom, grown);
      scale = between(start.width, pose.width, grown) / pose.width;
      // It grows out of its lower left corner, and is drawn from the middle of its foot.
      left -= (pose.width * (1 - scale)) / 2;
    }
    left += d * pose.travel - lean * (layer.depth - 0.55) * 26;
    bottom -= (layer.sinks ?? 0) * view.unit * risen;
    const way = Math.abs(d), near = layer.far ? ease(0.64, 0.2, way) : layer.strip ? ease(0.98, 0.78, way) : 1;
    write(element, "opacity", (near * (turns ? fits ? ease(0.1, 0.5, grown) : 1 - ease(0.25, 0.7, grown) : 1)).toFixed(3));
    write(element, "transform", `translate3d(${left.toFixed(2)}px, ${(-bottom).toFixed(2)}px, 0)${scale === 1 ? "" : ` scale(${scale.toFixed(4)})`}`);
  }

  /** The stage grows from the window that was pressed to its own size. The arch opens to a square on the way. */
  function drawWindow(grown: number) {
    if (!origin || grown >= 1) {
      write(world, "clipPath", "");
      for (const sky of skies) write(sky, "transform", "");
      return;
    }
    const { view: from, x: left, y: bottom } = origin, { width, height } = view;
    const x = between(left, 0, grown), y = between(bottom, 0, grown), wide = between(from.width, width, grown), high = between(from.height, height, grown);
    const round = from.arch ? ` round ${[wide * 0.5, wide * 0.5, 0, 0].map((size) => `${(size * (1 - grown)).toFixed(1)}px`).join(" ")} / ${[high * 0.4, high * 0.4, 0, 0].map((size) => `${(size * (1 - grown)).toFixed(1)}px`).join(" ")}` : "";
    write(world, "clipPath", `inset(${(height - y - high).toFixed(1)}px ${(width - x - wide).toFixed(1)}px ${y.toFixed(1)}px ${x.toFixed(1)}px${round})`);
    for (const sky of skies) write(sky, "transform", `translate3d(${x.toFixed(1)}px, ${(height - y - high).toFixed(1)}px, 0) scale(${(wide / width).toFixed(4)}, ${(high / height).toFixed(4)})`);
  }

  function draw(shown: Shown) {
    drawSky(shown.at);
    drawWindow(shown.grown ?? 1);
    for (const set of sets) {
      const d = set.index - shown.at, there = Math.abs(d) < 1.12;
      write(set.element, "visibility", there ? "visible" : "hidden");
      set.element.toggleAttribute("data-live", there && world.dataset.live !== undefined);
      if (!there) continue;
      for (const piece of set.pieces) drawPiece(piece, d, shown, shown.risen[set.index] ?? 0);
      drawSun(set, d, shown);
    }
  }

  /** Once the pictures of a place are there, or after a second at most. */
  function ready(place: number) {
    const pictures = [...world.querySelectorAll<HTMLImageElement>(`[data-scene="${place}"] img`)];
    return Promise.race([Promise.all(pictures.map((picture) => picture.decode().catch(() => undefined))), new Promise((resolve) => setTimeout(resolve, PATIENCE))]);
  }

  /** Where nothing moves by itself, the moment it is there is the one time it is drawn. */
  async function fetchCloth(src: string, now: number) {
    cloths.set(src, undefined);
    cloths.set(src, await clothOf(src).catch(() => undefined));
    wave(now);
  }

  /** The cloth of the flags, as it is at this moment. Says whether there was one to draw. */
  function wave(now: number) {
    let any = false;
    for (const { element, index } of sets) {
      if (element.style.visibility === "hidden") continue;
      for (const canvas of element.querySelectorAll<HTMLCanvasElement>("[data-cloth]")) {
        const src = canvas.dataset.cloth!;
        if (!cloths.has(src)) void fetchCloth(src, now);
        flutter(canvas, cloths.get(src), now + index * 400);
        any = true;
      }
    }
    return any;
  }

  return { fit, draw, ready, wave, skyOf: (place: number) => scenes[place].sky };
}

export type Scenery = ReturnType<typeof sceneryOf>;
