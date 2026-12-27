import { BEAT } from "@/components/landscape/flutter";
import { feel } from "@/components/movement/hand";
import { whenStill } from "@/components/movement/still";
import { groundAt, held, lasting, restOf, settling, travelled, wayTo, wordsAt } from "@/lib/design/day";
import { clamp, near, ring } from "@/lib/design/landscape";
import { savesData } from "@/lib/design/saves-data";
import { setStage, type Lean } from "./stage";

/** The first time the land comes into sight, the sun comes up. */
let risen = false;
/** Milliseconds. That is how long it takes, and how long it waits for its pictures. */
const SUNRISE = 2900;
const PATIENCE = 1300;

type Day = {
  /** The hours somebody can stay at, and the one they are at. */
  stops: number[];
  at: number;
  /** Somebody goes to another one. */
  onChoose: (index: number) => void;
};

/**
 * Runs the day in the window of the panorama. There is one hour, and an arrival, a pull, a push and a button all move it.
 * In a frame nothing but the place and the presence of things changes, and while nothing moves there are no frames.
 */
export function runDay(frame: HTMLElement, { stops, at, onChoose }: Day) {
  const stage = setStage(frame.querySelector<HTMLElement>("[data-stage]")!), words = [...frame.querySelectorAll<HTMLElement>("[data-words]")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), off = new AbortController();
  const { top, bottom } = frame.getBoundingClientRect(), inSight = top < innerHeight && bottom > 0;
  // Whoever comes back finds the hour they left. Nobody sees the day jump back to its beginning.
  let early = !risen && !inSight && !calm.matches && at === 0;
  let hour = early ? stops[0] - 0.5 : stops[at];
  /** Hours a second. */
  let speed = 0;
  let trip: { from: number; by: number; speed: number; lasts: number; done: number } | undefined;
  let pulled: { from: number } | undefined;
  let lean: Lean = [0, 0], leanTo: Lean = [0, 0];
  let seen = false, request = 0, beat = 0, last = 0, waved = 0, changed = false;

  const show = () => {
    stage.show(hour, lean);
    words[at].style.opacity = wordsAt(near(stops[at], ring(hour))).toFixed(3);
    const ground = groundAt(hour);
    if (frame.dataset.ground !== ground) frame.dataset.ground = ground;
    changed = false;
  };
  const tick = (now: number) => {
    request = 0;
    // A phone that was busy goes on from where it was, and does not jump.
    const passed = last ? Math.min(50, now - last) : 16;
    last = now;
    const leans = Math.hypot(leanTo[0] - lean[0], leanTo[1] - lean[1]) > 0.002;
    if (trip) {
      const { from, by, lasts } = trip, before = hour;
      trip.done += passed;
      const part = Math.min(1, trip.done / lasts);
      hour = from + travelled(by, trip.speed, part);
      speed = ((hour - before) * 1000) / passed;
      changed = true;
      if (part === 1) rest();
    }
    if (leans) lean = lean.map((value, axis) => value + (leanTo[axis] - value) * (1 - 0.94 ** (passed / 16.7))) as Lean;
    const waves = stage.waves(hour);
    if (waves && now - waved > BEAT) stage.wave(waved = now);
    if (leans || changed) show();
    if (trip || leans) return wake();
    last = 0;
    // Only the flag still moves.
    if (waves) beat = window.setTimeout(wake, BEAT);
  };
  const wake = () => {
    clearTimeout(beat);
    if (!request && seen && !calm.matches) request = requestAnimationFrame(tick);
  };
  const sleep = () => {
    clearTimeout(beat);
    cancelAnimationFrame(request);
    request = last = 0;
  };
  /** The pictures that are seen between two hours. */
  const bring = (from: number, to: number) => {
    const first = Math.floor(Math.min(from, to)), count = Math.ceil(Math.max(from, to)) - first + 1;
    return stage.bring(Array.from({ length: count }, (_, index) => first + index));
  };
  /** Those of the other hours, before somebody asks for them. To unpack a large picture is work, so they come one hour after the other, and never while the page moves. */
  const prepare = async () => {
    if (savesData()) return;
    for (const away of [1, -1, 2]) {
      await whenStill(off.signal);
      if (off.signal.aborted) return;
      await stage.bring([stops[at] + away]);
    }
  };
  /** At its goal the day stands still, and everything that was not needed so far is loaded. */
  const rest = () => {
    hour = stops[at];
    speed = 0;
    trip = undefined;
    void prepare();
  };
  const go = (index: number, by: number, lasts: number, from = speed) => {
    early = false;
    risen = true;
    if (index !== at) {
      words[at].toggleAttribute("inert", true);
      words[at].style.opacity = "";
      at = index;
      onChoose(index);
    }
    if (calm.matches) {
      rest();
      show();
      stage.fade();
      return;
    }
    void bring(hour, hour + by);
    trip = { from: hour, by, lasts, done: 0, speed: held(by, (from * lasts) / 1000) };
    wake();
  };
  const turn = (way: 1 | -1) => {
    const index = (at + way + stops.length) % stops.length, by = wayTo(stops[index], hour, way);
    go(index, by, lasting(by));
  };

  // One window of land for one hour, and never more than that in one pull.
  let width = 0, height = 0;
  const hoursOf = (pixels: number) => -pixels / width;
  feel(frame, {
    take: () => {
      early = false;
      risen = true;
      pulled = { from: hour };
      trip = undefined;
      speed = 0;
      void bring(hour - 1, hour + 1);
    },
    pull: (by) => {
      if (!pulled || calm.matches) return;
      hour = pulled.from + clamp(hoursOf(by), -1, 1);
      changed = true;
      wake();
    },
    leave: (by, thrown) => {
      if (!pulled) return;
      const from = calm.matches ? hour + clamp(hoursOf(by), -1, 1) : hour;
      pulled = undefined;
      const { stop, by: way } = restOf(stops, from, hoursOf(by), hoursOf(thrown));
      go(stop, way, settling(way), hoursOf(thrown));
    },
    push: turn
  }, off.signal);

  // The land leans to a mouse that moves, not to one that lies still while the page scrolls below it.
  frame.addEventListener("pointermove", ({ pointerType, buttons, movementX, movementY, clientX, clientY }) => {
    if (pointerType !== "mouse" || buttons || !(movementX || movementY)) return;
    const box = frame.getBoundingClientRect();
    leanTo = [(clientX - box.left) / box.width - 0.5, (clientY - box.top) / box.height - 0.5];
    wake();
  }, { signal: off.signal });
  frame.addEventListener("pointerleave", () => {
    leanTo = [0, 0];
    wake();
  }, { signal: off.signal });

  const size = (wide: number, high: number) => {
    if (wide === width && high === height) return;
    [width, height] = [wide, high];
    stage.measure(wide, high);
    show();
  };
  size(frame.clientWidth, frame.clientHeight);
  const sizes = new ResizeObserver(([{ contentRect }]) => size(contentRect.width, contentRect.height));
  sizes.observe(frame);

  // One screen before somebody is there, the first pictures are loaded: those of the hour they come to, and of the night before.
  let brought: Promise<unknown> | undefined;
  const nearby = new IntersectionObserver((entries) => {
    if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
    brought = stage.bring(early ? [Math.floor(hour), stops[0]] : [stops[at]]);
    nearby.disconnect();
    if (!early) void brought.then(prepare);
  }, { rootMargin: "100% 0px" });
  nearby.observe(frame);

  // The sun comes up once somebody stops at the land, or has scrolled most of it into sight.
  let open = () => {};
  const isOpen = new Promise<void>((done) => { open = done; });
  const rise = async () => {
    risen = true;
    await Promise.race([brought, new Promise((done) => setTimeout(done, PATIENCE))]);
    await Promise.race([whenStill(off.signal), isOpen]);
    if (early && !off.signal.aborted) go(at, 0.5, SUNRISE, 9);
  };
  const sight = new IntersectionObserver((entries) => {
    const { isIntersecting, intersectionRatio } = entries.at(-1)!;
    seen = isIntersecting;
    stage.live(seen);
    if (!seen) return sleep();
    if (early && !risen && intersectionRatio > 0.25) void rise();
    if (intersectionRatio > 0.75) open();
    wake();
  }, { threshold: [0, 0.3, 0.8] });
  sight.observe(frame);

  return {
    /** To one of the stops, on the shortest way. */
    goTo: (index: number) => {
      const by = wayTo(stops[index], hour);
      go(index, by, lasting(by));
    },
    turn,
    /** The page is hidden or gone. */
    end: () => {
      off.abort();
      sizes.disconnect();
      nearby.disconnect();
      sight.disconnect();
      sleep();
      stage.live(false);
      frame.removeAttribute("data-held");
      words[at].style.opacity = "";
    }
  };
}
