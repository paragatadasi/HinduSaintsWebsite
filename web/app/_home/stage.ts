import { clothOf, flutter } from "@/components/landscape/flutter";
import { LARGEST, LAYERS, lightAt, placeIn, presence } from "@/lib/design/day";
import { clamp, near, orbIn, panoramaView, ring, type Pose, type View } from "@/lib/design/landscape";
import { spare } from "@/lib/design/saves-data";

/** How far somebody leans to the side and up, from −0.5 to 0.5. */
export type Lean = [aside: number, up: number];

/** One thing on the stage. It is moved, covered and uncovered, and never painted again. */
function thing(element: HTMLElement | SVGElement) {
  const { style } = element;
  let seen = -1, place = "";
  return (much: number, where = "") => {
    const now = Math.round(much * 1000) / 1000;
    if (now !== seen) {
      if (now > 0 !== seen > 0 || seen < 0) {
        style.visibility = now > 0 ? "visible" : "hidden";
        element.toggleAttribute("data-out", now <= 0);
      }
      if (now > 0) style.opacity = String(now);
      seen = now;
    }
    if (now > 0 && where !== place) style.transform = place = where;
  };
}

const moved = (x: number, y = 0, scale = 1) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)${scale === 1 ? "" : ` scale(${scale.toFixed(4)})`}`;

/**
 * The stage of the panorama (day.tsx), ready to be moved. Whoever runs the day says how large the window is and what hour it
 * is, and nothing in here asks the page for a measure.
 */
export function setStage(stage: HTMLElement) {
  const all = (name: string) => [...stage.querySelectorAll<HTMLElement>(`[data-${name}]`)];
  const skies = all("sky").map(thing), lands = all("land"), layers = lands.map(thing), birds = thing(all("birds")[0]);
  const discs = all("orb"), suns = discs.slice(0, -1).map(thing), moon = thing(discs.at(-1)!);
  const [night] = all("dark"), dark = thing(night), cuts = thing(all("cuts")[0]), stars = thing(all("stars")[0]), [thread] = all("thread"), wipe = thing(thread), drawn = thing(thread.firstElementChild as SVGElement);
  const lights = all("shine"), [byDay, byNight] = lights.map(thing);
  const flag = LAYERS.findIndex((layer) => layer.flag), canvas = lands[flag].querySelector("canvas")!;
  const here = new Set<number>();
  let view: View, poses: Array<Pose | undefined> = [], broad = 0, cloth: ImageBitmap | undefined;

  /** A drawing takes part once its hour was asked for, and if it belongs to a window of this shape. The browser loads no other. */
  const call = () => [
    ...wants(night, here.has(3), () => unpack(night, view.width)),
    ...lands.flatMap((land, index) => wants(land, here.has(LAYERS[index].hour) && Boolean(poses[index]), () => (index === flag ? hoist() : unpack(land, poses[index]!.width))))
  ];
  const wants = (element: HTMLElement, wanted: boolean, arrive: () => Promise<void>) => {
    if (element.hasAttribute("data-called") === wanted) return [];
    element.toggleAttribute("data-called", wanted);
    return wanted ? [arrive().then(() => element.setAttribute("data-here", ""))] : [];
  };
  /** Decoded before it is needed, so nothing comes late in the middle of a way. */
  const unpack = async (element: HTMLElement, width: number) => {
    const picture = element.querySelector("img")!;
    spare(picture, width);
    picture.loading = "eager";
    await picture.decode().catch(() => undefined);
  };
  const hoist = async () => {
    cloth = await clothOf(canvas.dataset.cloth!).catch(() => undefined);
    flutter(canvas, cloth, 0);
  };

  return {
    /** The window has this size now. */
    measure(width: number, height: number) {
      view = panoramaView(width, height);
      poses = placeIn(view);
      lands.forEach(({ style }, index) => {
        const pose = poses[index];
        if (pose) Object.assign(style, { left: `${pose.left}px`, bottom: `${pose.bottom}px`, width: `${pose.width}px`, height: pose.height ? `${pose.height}px` : "" });
      });
      for (const { style } of discs) style.width = style.height = `${LARGEST * view.unit}px`;
      broad = clamp(width * 0.21, 150, 360);
      const brim = poses.find((pose) => pose?.brim)!.brim!;
      lights.forEach(({ style }, index) => Object.assign(style, { width: `${broad}px`, height: `${index ? 27 * view.unit : brim}px` }));
      // The flag is drawn anew all the time, so it is not much finer than the screen.
      canvas.width = Math.round(Math.min(840, poses[flag]!.width * Math.max(2, devicePixelRatio)));
      canvas.height = Math.round(canvas.width / 2);
      flutter(canvas, cloth, 0);
      void call();
    },
    /** Loads the pictures of these hours, and says when all of them can be shown. */
    bring(hours: number[]) {
      for (const hour of hours) here.add(ring(hour));
      return Promise.all(call());
    },
    show(hour: number, [aside, up]: Lean) {
      const { sky, over, sun, suns: parts, moon: high, moonlight, night: starlight, dark: engraved, cuts: marks, birds: flock, shine, thread: spun, drift } = lightAt(hour);
      const { width, height, unit } = view, largest = LARGEST * unit;
      skies.forEach((show, index) => show(index === sky ? 1 : index === sky + 1 ? over : 0));
      layers.forEach((show, index) => {
        const pose = poses[index], { hour: own, depth } = LAYERS[index];
        if (!pose) return;
        const away = near(own, ring(hour));
        show(presence(LAYERS[index], away), moved(away * pose.travel - aside * (depth - 0.55) * 26, -up * (depth - 0.5) * 9));
      });
      const disc = ({ x, y, size }: ReturnType<typeof orbIn>) => moved(x - largest / 2 - aside * 3, height - y - largest / 2, size / largest);
      const at = orbIn(sun, view), where = disc(at);
      suns.forEach((show, index) => show(parts[index], where));
      moon(moonlight, disc(orbIn(high, view)));
      dark(engraved);
      stars(starlight, moved((3.2 - ring(hour)) * width * 0.05));
      cuts(marks, moved(drift * width * 0.016));
      birds(flock);
      // The thread is drawn from star to star: its window opens, and what is in it stays where it is.
      wipe(spun && 1, `translateX(${((spun - 1) * 100).toFixed(2)}%)`);
      drawn(spun && 1, `translateX(${((1 - spun) * 100).toFixed(2)}%)`);
      byDay(shine.day, moved(at.x - broad / 2 - aside * 3));
      byNight(shine.night, moved(at.x - broad / 2 - aside * 3));
    },
    /** Whether the flag can be seen. It moves in the wind of the moment. */
    waves: (hour: number) => here.has(0) && Math.abs(near(0, ring(hour))) < 0.95,
    wave: (time: number) => flutter(canvas, cloth, time),
    /** Everything that moves by itself does so only while somebody looks. */
    live: (seen: boolean) => stage.toggleAttribute("data-live", seen),
    /** For somebody who asked for less movement: another hour, and nothing between the two. */
    fade: () => stage.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220, easing: "ease-out" })
  };
}
