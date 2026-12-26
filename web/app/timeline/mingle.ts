import { across, follow, nearest, risesAt, through, type Point } from "@/lib/design/lens";

type Options = {
  /** Everything that listens. Its faces are [data-face], in the order of time. */
  crowd: HTMLElement;
  /** What rises from them. */
  cover: HTMLElement;
  /** Whose cover it is now. Nobody's, once it is gone. */
  onRise: (who: number | undefined) => void;
  /** Somebody stays with this one or has touched them, and may open their page next. */
  onReach: (who: number) => void;
  /** Somebody wants to meet this one. */
  onMeet: (who: number) => void;
};

/** Pixels a finger moves before it is clear what it wants: less was only a touch. And how much farther sideways than up or down. */
const TOUCHED = 6;
const SIDEWAYS = 1.5;
/** Milliseconds a finger rests until the crowd opens below it. One that wants to scroll has moved by then. */
const RESTS = 300;
/** Milliseconds until somebody stays with a face, and has seen who it is. A finger that only passes by asks for nothing. */
const STAYS = 90;
/** Milliseconds a page still counts as rolling. The finger that stops it means nobody. */
const ROLLS = 120;
/** A finger that slides and is farther away from everybody than this, in pitches, means nobody. */
const REACH = 2;
/** How far above the finger a cover stands, in pitches, how far it comes up, and how small it is at first. */
const GAP = 1.35;
const RISE = 1.2;
const SMALL = 0.72;

/**
 * Goes through the crowd as on the museum's entrance screen. Slide across the faces to see who is there, and lift to meet
 * the one under the finger. A page has to scroll as well, so a finger that goes up or down does that. One that goes
 * sideways, or rests for a moment, opens the crowd and may then go anywhere. If it flies off, it meets nobody. A mouse is
 * a finger that always touches.
 */
export function mingle({ crowd, cover, onRise, onReach, onMeet }: Options, signal: AbortSignal) {
  const faces = [...crowd.querySelectorAll<HTMLElement>("[data-face]")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const on = <Type extends keyof HTMLElementEventMap>(type: Type, react: (event: HTMLElementEventMap[Type]) => void, how?: AddEventListenerOptions) => crowd.addEventListener(type, react, { signal, ...how });

  /* ------------------------------------------------------------ measuring */

  let spots: Point[] = [], pitch = 0, size = { wide: 0, high: 0 }, clear = { top: 0, side: 0 }, known = false;
  /** Where the crowd begins in the window, and which part of it can be seen there. */
  let corner: Point = { x: 0, y: 0 }, room = { left: 0, top: 0, right: 0, bottom: 0 };

  /** Where everybody stands, without the lens. All points are measured from the corner of the crowd. On the way nobody asks for a measure. */
  function measure() {
    if (!known) arrive();
    const { left, top } = crowd.getBoundingClientRect();
    corner = { x: left, y: top };
    room = { left: clear.side - left, top: clear.top - top, right: document.documentElement.clientWidth - clear.side - left, bottom: innerHeight - clear.side - top };
  }
  function arrive() {
    known = true;
    spots = faces.map(({ offsetLeft, offsetTop, offsetWidth, offsetHeight }) => ({ x: offsetLeft + offsetWidth / 2, y: offsetTop + offsetHeight / 2 }));
    pitch = faces[0]?.offsetWidth ?? 0;
    size = { wide: cover.offsetWidth, high: cover.offsetHeight };
    // The stylesheet says how far a cover keeps away from the header and from the edges of the window.
    const { scrollMarginTop, scrollMarginLeft } = getComputedStyle(cover);
    clear = { top: parseFloat(scrollMarginTop), side: parseFloat(scrollMarginLeft) };
  }
  const pointOf = ({ clientX, clientY }: MouseEvent): Point => ({ x: clientX - corner.x, y: clientY - corner.y });

  const resized = new ResizeObserver(() => {
    known = false;
    if (by !== "name" || who === undefined) return;
    measure();
    goal = spots[who];
    wake();
  });
  resized.observe(crowd);

  /* -------------------------------------------------------------- drawing */

  /** What holds the crowd open, and whom it means. `goal` is where that is, and the lens is on its way there. */
  let by: "finger" | "pointer" | "name" | undefined, who: number | undefined, goal: Point = { x: 0, y: 0 }, at = goal, open = 0;
  /** The cover: where its middle is, and how far it has risen. `hand` tells whether a hand hides what is below. */
  let place = goal, risen = 0, hand = false;
  let frame = 0, before = 0;
  const near = new Set<number>();

  function wake() {
    if (frame || signal.aborted) return;
    before = performance.now() - 16;
    frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    const seconds = Math.min(64, Math.max(0, now - before)) / 1000, still = calm.matches;
    const soft = (value: number, to: number, rate: number, close: number) => (still || Math.abs(to - value) < close ? to : value + (to - value) * follow(rate, seconds));
    const glide = (from: Point, to: Point, rate: number) => ({ x: soft(from.x, to.x, rate, 0.2), y: soft(from.y, to.y, rate, 0.2) });
    before = now;

    const wide = by && !still ? 1 : 0;
    at = open < 0.02 ? goal : glide(at, goal, by === "name" ? 18 : 90);
    open = soft(open, wide, wide ? 28 : 14, 0.004);
    faces.forEach((face, index) => {
      const { x, y, scale } = through(spots[index], at, pitch, open);
      const moves = scale > 1.004;
      if (moves !== near.has(index)) {
        face.toggleAttribute("data-near", moves);
        if (moves) near.add(index);
        else near.delete(index);
        if (!moves) face.style.transform = "";
      }
      if (moves) face.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
    });

    const shown = who === undefined ? 0 : 1;
    // Without movement it stands at the face and does not follow the hand.
    const to = who === undefined ? place : risesAt(still ? spots[who] : goal, spots[who], size, GAP * pitch, room, hand);
    place = risen < 0.05 ? to : glide(place, to, 26);
    risen = soft(risen, shown, shown ? 30 : 16, 0.004);
    cover.style.transform = `translate(${(place.x - size.wide / 2).toFixed(1)}px, ${(place.y - size.high / 2 + (1 - risen) * RISE * pitch).toFixed(1)}px) scale(${(SMALL + (1 - SMALL) * risen).toFixed(3)})`;
    cover.style.opacity = Math.min(1, risen * 1.5).toFixed(2);
    cover.toggleAttribute("data-risen", risen > 0);
    if (!risen) onRise(undefined);

    const moving = open !== wide || risen !== shown || at.x !== goal.x || at.y !== goal.y || place.x !== to.x || place.y !== to.y;
    crowd.toggleAttribute("data-moving", moving);
    frame = moving ? requestAnimationFrame(draw) : 0;
  }

  /* ------------------------------------------------------------- choosing */

  /** Whether somebody has stayed long enough to see who it is. */
  let seen = false;

  function mean(next: number | undefined) {
    if (next === who) return;
    clearTimeout(stays);
    seen = false;
    if (who !== undefined) faces[who].removeAttribute("data-held");
    who = next;
    if (next === undefined) return;
    faces[next].setAttribute("data-held", "");
    onRise(next);
    stays = setTimeout(() => {
      seen = true;
      onReach(next);
    }, STAYS);
  }

  /** A finger or a pointer is here. At first the crowd opens a little at once, and then softly. */
  function touch(event: MouseEvent, what: "finger" | "pointer") {
    if (by !== what) {
      measure();
      open = Math.max(open, 0.35);
      by = what;
      hand = what === "finger";
      cover.removeAttribute("data-rests");
    }
    goal = pointOf(event);
    // Some stand behind the header, where nobody sees them. To choose nobody, a finger can slide up there.
    mean(event.clientY < clear.top ? undefined : nearest(spots, goal, REACH * pitch));
    wake();
  }

  /** Somebody is looked for by name, or the keyboard has come to them. Their cover stays, and can be pressed itself. */
  function present(index: number) {
    measure();
    by = "name";
    hand = leaving = false;
    goal = spots[index];
    mean(index);
    for (const face of faces) if (!face.tabIndex) face.tabIndex = -1;
    faces[index].tabIndex = 0;
    cover.setAttribute("data-rests", "");
    // The page only scrolls when this face cannot be seen, because it is outside of the window or behind what stays above.
    const top = corner.y + goal.y;
    if (top < clear.top + 1.5 * pitch || top > innerHeight - pitch) scrollBy({ top: top - innerHeight * 0.55, behavior: calm.matches ? "instant" : "smooth" });
    wake();
  }

  /** Everybody goes back to their place. */
  function leave() {
    clearTimeout(rest);
    start = by = undefined;
    leaving = false;
    mean(undefined);
    wake();
  }

  /** The crowd closes, and the cover waits for the page, which grows out of it. */
  function meet(index: number) {
    mean(index);
    by = undefined;
    leaving = true;
    wake();
    onMeet(index);
  }

  /* --------------------------------------------------------------- a hand */

  /** Where a finger came down that has not decided yet. */
  let start: Point | undefined, rest: ReturnType<typeof setTimeout> | undefined, stays: ReturnType<typeof setTimeout> | undefined;
  /** The finger has slid. The click a browser may make of that must not open anybody else. */
  let slid = false;
  /** Somebody was chosen, and their page is on its way. */
  let leaving = false;
  let pointer: Point = { x: -1, y: -1 }, rolled = -Infinity;
  const onCover = ({ target }: Event) => cover.contains(target as Node);
  const faceOf = ({ target }: Event) => faces.indexOf((target as Element).closest<HTMLElement>("[data-face]")!);

  on("pointerdown", (event) => {
    const { isPrimary, button, pointerType, clientX: x, clientY: y, timeStamp } = event;
    if (!isPrimary) return;
    slid = leaving = false;
    if (button) return;
    hand = pointerType === "touch";
    if (!hand || onCover(event)) return;
    start = { x, y };
    clearTimeout(rest);
    if (timeStamp - rolled < ROLLS) return;
    const below = faceOf(event);
    if (below >= 0) onReach(below);
    rest = setTimeout(() => {
      touch(event, "finger");
      slid = seen = true;
    }, RESTS);
  });
  on("pointermove", (event) => {
    const { isPrimary, pointerType, clientX: x, clientY: y } = event;
    if (!isPrimary) return;
    if (pointerType !== "touch") {
      // The page can also pass below a pointer that lies still. And somebody who has clicked does not choose any more.
      if ((x === pointer.x && y === pointer.y) || leaving || (by === "name" && onCover(event))) return;
      pointer = { x, y };
      return touch(event, "pointer");
    }
    if (by === "finger") return touch(event, "finger");
    if (!start) return;
    const [sideways, along] = [Math.abs(x - start.x), Math.abs(y - start.y)];
    if (Math.hypot(sideways, along) < TOUCHED) return;
    clearTimeout(rest);
    // In between it is not clear yet, and the page may still begin to scroll.
    if (sideways >= along && sideways < SIDEWAYS * along) return;
    start = undefined;
    if (along > sideways) return;
    slid = true;
    touch(event, "finger");
  });
  on("pointerup", ({ isPrimary }) => {
    if (!isPrimary) return;
    clearTimeout(rest);
    start = undefined;
    if (by !== "finger") return;
    if (who === undefined || !seen) leave();
    else meet(who);
  });
  on("pointercancel", ({ isPrimary }) => {
    if (!isPrimary) return;
    clearTimeout(rest);
    start = undefined;
    if (by === "finger") leave();
  });
  on("pointerleave", () => {
    if (by === "pointer") leave();
  });
  // Once a finger slides over the faces, it is ours. Otherwise the browser takes it back to scroll the page.
  on("touchmove", (event) => {
    if (by === "finger" && event.cancelable) event.preventDefault();
  }, { passive: false });
  // A long touch on a link would open a menu, on Windows only after it, and a mouse would carry the link away.
  on("contextmenu", (event) => {
    if (slid || start) event.preventDefault();
  });
  on("dragstart", (event) => event.preventDefault());
  // Whoever presses the cover does not leave the face it belongs to.
  on("mousedown", (event) => {
    if (onCover(event)) event.preventDefault();
  });

  on("click", (event) => {
    if (slid && event.detail) {
      slid = false;
      return event.preventDefault();
    }
    // Into a new tab or window: a face is a link like every other.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (by !== "pointer" && !onCover(event)) {
      // A mere touch, or a key: this one has not risen yet.
      const index = faceOf(event);
      if (index < 0) return;
      measure();
      goal = spots[index];
      mean(index);
    }
    if (who === undefined) return;
    event.preventDefault();
    meet(who);
  });

  addEventListener("scroll", ({ timeStamp }) => {
    rolled = timeStamp;
    if (by === "pointer") leave();
    if (!by) return;
    // The page may still be on its way to somebody who was looked for, and their cover has to stay in the window.
    measure();
    wake();
  }, { passive: true, signal });

  /* --------------------------------------------------------- the keyboard */

  on("focusin", (event) => {
    const index = faceOf(event);
    if (index >= 0 && faces[index].matches(":focus-visible")) present(index);
  });
  on("focusout", ({ relatedTarget }) => {
    if (by === "name" && !crowd.contains(relatedTarget as Node | null)) leave();
  });
  on("keydown", (event) => {
    const from = faceOf(event);
    if (from < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") return leave();
    measure();
    const century = faces[from].closest("ul")!;
    const ways: Record<string, () => number | undefined> = {
      ArrowRight: () => from + 1,
      ArrowLeft: () => from - 1,
      ArrowDown: () => across(spots, from, 1),
      ArrowUp: () => across(spots, from, -1),
      Home: () => faces.findIndex((face) => century.contains(face)),
      End: () => faces.findLastIndex((face) => century.contains(face))
    };
    const next = faces[ways[event.key]?.() ?? -1];
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
  });

  // The page stays in memory after somebody has left it. When they come back, everybody stands in their place.
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    clearTimeout(rest);
    clearTimeout(stays);
    resized.disconnect();
    for (const index of near) {
      faces[index].removeAttribute("data-near");
      faces[index].style.transform = "";
    }
    if (who !== undefined) faces[who].removeAttribute("data-held");
    for (const mark of ["data-risen", "data-rests"]) cover.removeAttribute(mark);
    crowd.removeAttribute("data-moving");
    onRise(undefined);
  });

  return {
    present,
    /** Brings somebody forward by name, and the keyboard goes on from there. */
    find(index: number) {
      faces[index].focus({ preventScroll: true });
      present(index);
    }
  };
}
