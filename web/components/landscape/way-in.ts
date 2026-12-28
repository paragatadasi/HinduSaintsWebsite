import { midway, soft, type Box } from "@/lib/design/way-in";
import type { Departure } from "./departure";
import styles from "./way-in.module.css";

/** Milliseconds that the pictures may still need until they are drawn. Before that nothing moves. */
const PATIENCE = 320;
/** Somebody did something else meanwhile: the page hurries to its end, and what lies over it is gone even sooner. */
const HURRY = 420;
const GONE = 160;
/** The words of the picture let go one after the other. */
const LEAVE = 260;
const APART = 28;
/** Between two of these moments a browser goes straight on, and nobody sees it. */
const STEP = 40;

/** How the picture grows (lib/design/way-in.ts), in the words of CSS. */
export const SOFT = "cubic-bezier(0.42, 0.06, 0.3, 1)";
/** For what comes to rest on the page. */
export const REST = "cubic-bezier(0.2, 0.75, 0.25, 1)";

/** The opening of an arch (components/pictures/arch.module.css), and what becomes of it. */
const ARCH = "50% 50% 0 0 / 40% 40% 0 0";
const FLAT = "0% 0% 0 0 / 0% 0% 0 0";

export type Timing = Omit<KeyframeAnimationOptions, "fill">;
type Mover = (element: Element, frames: Keyframe[], timing: Timing) => Animation;
export type Way = ReturnType<typeof openWay>;

const lay = (parent: HTMLElement, className: string) => {
  const element = document.createElement("div");
  element.className = className;
  parent.append(element);
  return element;
};

export const place = <One extends HTMLElement>(element: One, { x, y, width, height }: Box) => {
  Object.assign(element.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
  return element;
};

/** Lays a part of a picture into another box, which it fills from now on. */
export const fill = (box: HTMLElement, part: HTMLElement) => {
  Object.assign(part.style, { position: "absolute", inset: "0", width: "100%", height: "100%", transform: "none", translate: "none", opacity: "1" });
  box.append(part);
};

/** A movement that a stylesheet cannot describe, in small steps: what something is like at every moment from `from` to `to`. */
export const inSteps = (from: number, to: number, look: (time: number) => Keyframe, step = STEP) => {
  const count = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: count + 1 }, (_, index) => look(from + ((to - from) * index) / count));
};

/**
 * The sheet on which a picture grows until it is the page. It lies over the page and below the header, shows at first exactly
 * what was there before, and takes itself away at the end. Whoever enters says what moves (components/sky/arrival.ts and
 * app/experiences/lotus-pond/arrival.ts), on the sheet and on the page itself. All of it has one clock.
 *
 * A press, a key or a turn of the wheel ends it at once, and still does what it was meant to do.
 */
export function openWay({ box, from, print }: Departure) {
  const sheet = lay(document.body, styles.sheet), mat = lay(sheet, styles.mat), frame = lay(sheet, styles.frame), over = lay(sheet, styles.over);
  sheet.inert = true;
  sheet.setAttribute("aria-hidden", "true");
  const { x: left, y: top, width, height } = sheet.getBoundingClientRect(), wide = innerWidth;
  /** Where something lies on the sheet. */
  const local = (of: Element | Box): Box => {
    const { x, y, width: across, height: high } = of instanceof Element ? of.getBoundingClientRect() : of;
    return { x: x - left, y: y - top, width: across, height: high };
  };

  const start = local(box), isArch = from === "arch";
  const cut = ({ x, y, width: across, height: high }: Box, round: string) => `inset(${[y, width - x - across, height - y - high, x].map((edge) => `${edge.toFixed(1)}px`).join(" ")} round ${round})`;
  frame.style.clipPath = cut(start, isArch ? ARCH : FLAT);
  const picture = place(lay(frame, styles.piece), start);
  // Whoever enters takes it apart, and may have to begin anew.
  picture.append(print!.copy.cloneNode(true));

  const held: Animation[] = [], page: Animation[] = [], turns: Array<{ at: number; what: () => void }> = [], last: Array<() => void> = [];
  const off = new AbortController();
  let since = 0, request = 0, isOver = false;

  /** Moves something on the sheet. */
  const run: Mover = (element, frames, timing) => {
    const movement = element.animate(frames, { fill: "both", ...timing });
    held.push(movement);
    return movement;
  };
  /** Moves something of the page itself, which is at the end as the page wants it. */
  const onPage: Mover = (element, frames, timing) => {
    const movement = element.animate(frames, { fill: "backwards", ...timing });
    page.push(movement);
    return movement;
  };
  /** Moves something along a path, by `run` or `onPage`. A piece of the sheet is laid out where it ends, so it is sharp there. */
  const follow = (element: HTMLElement, path: (time: number) => Box, lasts: number, by: Mover = run) => {
    const end = path(lasts);
    if (by === run) place(element, end);
    return by(element, inSteps(0, lasts, (time) => {
      const { x, y, width: across, height: high } = path(time);
      return { transform: `translate3d(${(x - end.x + (across - end.width) / 2).toFixed(2)}px, ${(y - end.y + (high - end.height) / 2).toFixed(2)}px, 0) scale(${(across / end.width).toFixed(5)}, ${(high / end.height).toFixed(5)})` };
    }), { duration: lasts });
  };

  /** A part of the picture, or of the page, as a piece of its own. It lies above the pieces before it. */
  const piece = (part?: HTMLElement) => {
    const holder = lay(frame, styles.piece);
    if (part) fill(holder, part);
    return holder;
  };
  /** Where a part of the picture stood. */
  const boxOf = (part: Element) => local(print!.boxes[Number(part.getAttribute("data-part"))]);

  /**
   * The frame grows from the picture to the whole room. The print of a door swells with it, and dissolves into the pieces behind
   * it. Says where that print is, for what goes along with it.
   */
  const grow = (room: Box, lasts: number, dissolve: Timing) => {
    const swells = (time: number): Box => {
      const { x, y, width: across, height: high } = midway(start, room, soft(time / lasts)), larger = Math.max(across / start.width, high / start.height);
      return { x: x + (across - start.width * larger) / 2, y: y + (high - start.height * larger) / 2, width: start.width * larger, height: start.height * larger };
    };
    run(frame, [{ clipPath: cut(start, isArch ? ARCH : FLAT) }, { clipPath: cut(room, FLAT) }], { duration: lasts, easing: SOFT });
    if (isArch) {
      picture.style.zIndex = "1";
      follow(picture, swells, lasts);
      run(picture, [{ opacity: 1 }, { opacity: 0 }], { easing: "ease-in-out", ...dissolve });
    }
    turns.push({ at: lasts, what: () => mat.remove() });
    return swells;
  };

  /** On Home the picture is a window with words in it. Its painted stage stays in the frame, and the words lie above everything. */
  const takeApart = () => {
    const stage = picture.querySelector<HTMLElement>("[data-stage]");
    if (!stage) return { words: [] };
    const words = place(lay(over, styles.piece), start);
    words.append(...picture.children);
    picture.append(stage);
    return { stage, words: [...words.querySelectorAll<HTMLElement>("h2, [data-words]:not([inert]) > *, button")] };
  };

  /** The words of the picture leave while everything else still waits. */
  const letGo = (words: HTMLElement[]) => words.forEach((element, index) => element.animate([{}, { opacity: 0, transform: "translateY(-0.75em)" }], { duration: LEAVE, delay: index * APART, easing: "ease-in", fill: "forwards" }));

  const end = (hurried = false) => {
    if (isOver) return;
    isOver = true;
    off.abort();
    cancelAnimationFrame(request);
    for (const what of last) what();
    if (!hurried) {
      for (const movement of page) movement.cancel();
      sheet.remove();
      return;
    }
    for (const movement of page) {
      movement.play();
      const rest = Number(movement.effect!.getComputedTiming().endTime) - Number(movement.currentTime);
      if (rest > HURRY) movement.updatePlaybackRate(rest / HURRY);
    }
    sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: GONE, fill: "forwards" }).finished.then(() => sheet.remove(), () => sheet.remove());
  };

  /** Everything waits in its first moment, which looks like the page that was left, until its pictures are drawn. Then it goes, until `show` says that it is over. */
  const begin = async (show: (time: number) => boolean) => {
    const waiting = [...held, ...page];
    for (const movement of waiting) movement.pause();
    const hurry = (event: Event) => {
      // On a phone the bar with the address comes and goes, and the window with it.
      if (event.type === "resize" && innerWidth === wide) return;
      if (event instanceof KeyboardEvent && (event.repeat || ["Shift", "Control", "Alt", "Meta"].includes(event.key))) return;
      end(true);
    };
    for (const type of ["pointerdown", "keydown", "wheel", "touchmove", "resize"]) addEventListener(type, hurry, { signal: off.signal, passive: true, capture: true });
    document.addEventListener("visibilitychange", () => end(), { signal: off.signal });
    await Promise.race([Promise.allSettled([...sheet.querySelectorAll("img")].map((image) => image.decode())), new Promise((done) => setTimeout(done, PATIENCE))]);
    // What was just laid out is painted once, before it moves.
    for (let frames = 0; frames < 3; frames += 1) await new Promise(requestAnimationFrame);
    if (isOver) return;
    since = Number(document.timeline.currentTime);
    for (const movement of waiting) movement.startTime = since;
    turns.sort((one, other) => one.at - other.at);
    const tick = () => {
      const time = Number(document.timeline.currentTime) - since;
      while (turns.length && turns[0].at <= time) turns.shift()!.what();
      if (show(time)) end();
      else request = requestAnimationFrame(tick);
    };
    tick();
  };

  return {
    frame, over, picture, width, height, start, local, boxOf, piece, takeApart, run, onPage, follow, grow, letGo, begin,
    /** The end, without a hurry: the page was left. */
    end: () => end(),
    /** Something that happens at a moment of the way. */
    at: (time: number, what: () => void) => turns.push({ at: time, what }),
    /** Something that has to happen at the end, however it comes. */
    finally: (what: () => void) => last.push(what),
    /** These wait a little longer than it was planned. */
    delay: (movements: Animation[], by: number) => movements.forEach((movement) => { movement.startTime = since + by; })
  };
}
