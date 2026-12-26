import { nameOf, type Departure } from "@/components/landscape/departure";
import { archView, between, clamp, ease, panoramaView } from "@/lib/design/landscape";
import { TALL, walkView, type WalkView } from "@/lib/design/pilgrimages";
import { endOf, momentAt, roadOf, startOf, stretchAt, type Stretch } from "@/lib/design/road";
import { sceneryOf, type Origin } from "./scenery";
import { wordsOf } from "./words";

type Options = {
  /** The whole road, the stage that stays in the window while somebody walks along it, and what is seen on that. */
  road: HTMLElement;
  stage: HTMLElement;
  view: HTMLElement;
  world: HTMLElement;
  slug: string;
  /** Somebody has come to another place. */
  onPlace: (place: number) => void;
  /** Its pictures will be needed at once. */
  onFar: (place: number) => void;
  /** The pictures of a place are there, and it is time for those beside it. */
  onNear: (place: number) => void;
  /** Somebody has been resting at a place for a moment, so there is time for one more. */
  onRest: (place: number) => void;
  /** Words that lie open over the picture are put back. */
  onFold: () => void;
  /** On a phone, the keyboard has come to a link in the part of a text that is not seen. */
  onOpen: (place: number) => void;
  /** Somebody has come to the place they asked for. */
  onArrive: (place: number) => void;
};

/** The page is scrolled in steps, and the land follows it evenly: after this many milliseconds a third of the way is left. */
const FOLLOW = 75;
/** Somebody who stopped between two places walks on after this time. A finger may only have been lifted to push again. */
const PAUSE = 260;
const LIFT = 320;
const REST = 1000;
/** Whoever asks for the same place again on the way there arrives within this time. */
const HURRY = 700;
/** How long the page takes to grow out of the picture that was pressed, in seconds. */
const GROW = 1.35;

const both = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const soft = (t: number) => 1 - (1 - t) ** 3;

/**
 * Walks along the road. The page itself is only scrolled by the people, or set to the place they asked for. The land is a
 * little behind: a glide starts at the way that is left and lets it shrink to nothing. So a glide never works against a
 * finger or a wheel, and an iPhone, which goes on scrolling by itself, has nothing to stop.
 */
export function setOut({ road: article, stage, view: seen, world, slug, onPlace, onFar, onNear, onRest, onFold, onOpen, onArrive }: Options) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), tall = matchMedia(TALL);
  const scenery = sceneryOf(world, slug), words = wordsOf(stage), last = words.all.length - 1;
  const marks = [...article.querySelectorAll<HTMLElement>("[data-mark]")];
  const off = new AbortController();

  let view: WalkView, road: Stretch[] = [], over: number[] = [], length = 0, top = 0;
  /** How far down the page is, where that is on the road, and what follows it. */
  let known = scrollY, scrolled = 0, eased = 0;
  let glide: { left: number; since: number; time: number; curve: (t: number) => number } | undefined;
  let hand: { id: number; x: number; y: number; place: number; from: number; drags: boolean; speed: number; last: number; at: number; left: number } | undefined;
  let entry: { since: number; origin?: Origin; arch?: boolean } | undefined;
  let place = -1, forward = true, touching = false, dropped = 0, fresh = 0, gone = false;
  let lean = 0, leanTo = 0, frame = 0, before = 0, drawn = "", settle = 0, rest = 0, asked = 0;

  const read = () => clamp(known - top, 0, length);
  const offset = (now: number) => (glide ? glide.left * (1 - glide.curve(clamp((now - glide.since) / glide.time))) : hand?.left ?? 0);
  const here = (now = performance.now()) => clamp(eased + offset(now), 0, length);
  const goalOf = (at: number) => (at ? startOf(road, at) : 0);

  /* ------------------------------------------------------------ measuring */

  function fit(keep = true) {
    const width = stage.clientWidth, height = stage.clientHeight, { position, top: under } = getComputedStyle(stage);
    // While a stylesheet is being exchanged there is nothing to measure.
    if (!width || !height || (road.length && position !== "sticky")) return;
    const old = keep && road.length ? stretchAt(road, scrolled) : undefined, past = Math.max(0, known - top - length);
    onFold();
    view = walkView(width, height, tall.matches);
    ({ over, room: view.room } = words.fit(view, slug === "twelve-forests"));
    scenery.fit(view, entry?.origin);
    road = roadOf({ places: last, height, over, calm: calm.matches });
    length = road.at(-1)!.to;
    article.style.height = `${length + height}px`;
    marks.forEach((mark, index) => {
      mark.style.top = `${startOf(road, index + 1)}px`;
    });
    top = article.getBoundingClientRect().top + scrollY - (parseFloat(under) || 0);
    if (old) {
      const same = road.find(({ kind, place: of }) => kind === old.stretch.kind && of === old.stretch.place)!;
      jump(between(same.from, same.to, old.part) + past);
    } else {
      scrolled = eased = read();
    }
    show();
  }

  /** Sets the page to a point of the road or below it, and the land with it. */
  function jump(y: number) {
    scrollTo({ top: top + y, behavior: "instant" });
    known = scrollY;
    scrolled = eased = Math.min(y, length);
  }

  /* ------------------------------------------------------------- drawing */

  function show(now = performance.now()) {
    const y = here(now), moment = momentAt(road, y, { height: view.height, over, calm: calm.matches });
    const { grown, open } = entering(now);
    scenery.draw({ at: moment.at, risen: moment.risen, lean, origin: entry?.origin, grown, open });
    words.draw(moment.words);
    if (calm.matches) scenery.wave(0);
    // Whoever flies past many places does not need all of their pictures.
    if (moment.place === place || Math.abs(scrolled - eased) > view.height * 1.5) return;
    place = moment.place;
    onPlace(place);
  }

  function tick(now: number) {
    frame = 0;
    const time = Math.min(64, now - before);
    before = now;
    scrolled = read();
    eased = calm.matches || now < fresh ? scrolled : eased + (scrolled - eased) * (1 - Math.exp(-time / FOLLOW));
    if (Math.abs(scrolled - eased) < 0.3) eased = scrolled;
    if (glide && now - glide.since >= glide.time) {
      glide = undefined;
      onArrive(place);
      later();
    }
    lean = Math.abs(leanTo - lean) < 0.001 ? leanTo : lean + (leanTo - lean) * (1 - Math.exp(-time / 270));
    const state = `${here(now).toFixed(1)} ${lean.toFixed(3)}`;
    if (entry || state !== drawn) {
      drawn = state;
      show(now);
    }
    if (entry && now - entry.since > (entry.origin ? GROW + 1.3 : 1.5) * 1000) {
      entry = undefined;
      drawn = "";
    }
    const waves = !calm.matches && scenery.wave(now);
    if (glide || entry || waves || drawn === "" || scrolled !== eased || lean !== leanTo || now < fresh) wake();
  }

  /** Nothing is drawn while nobody sees it, or while nothing moves. */
  function wake() {
    if (frame || gone || world.dataset.live === undefined) return;
    before = Math.max(before, performance.now() - 17);
    frame = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------- walking */

  /** Sets the page to where somebody wants to be, and lets the land catch up. */
  function walk(y: number, time: number, curve = both) {
    clearTimeout(settle);
    const from = here(), below = scrollY - top - length;
    entry = undefined;
    hand = undefined;
    jump(y);
    glide = calm.matches ? undefined : { left: from - y, since: performance.now(), time, curve };
    // From below the walk the stage comes back into the window first.
    if (below > 0 && !calm.matches) stage.animate([{ translate: `0 ${-below}px` }, { translate: "0 0" }], { duration: 480, easing: "ease-out" });
    drawn = "";
    if (calm.matches) {
      show();
      onArrive(place);
    }
    wake();
  }

  /** To the next place or the one before on foot. Any other lies too far away: the scene closes, and somebody arrives there on foot. */
  function go(to: number) {
    const goal = clamp(to, 0, last), way = Math.abs(goal - place), now = performance.now();
    onFold();
    asked++;
    if (way && glide && Math.abs(scrolled - goalOf(goal)) < 1) {
      if (glide.curve !== soft) glide = { left: offset(now), since: now, time: clamp(glide.since + glide.time - now, 1, HURRY), curve: soft };
      return;
    }
    if (way === 1) return walk(goalOf(goal), goal > place ? 2500 : 1900);
    if (!way) return walk(goalOf(goal), 500);
    onFar(goal);
    if (calm.matches) return walk(goalOf(goal), 0);
    void hop(goal);
  }

  async function hop(goal: number) {
    const mine = asked;
    clearTimeout(settle);
    // Behind the closing scene is the sky somebody is going to.
    const [above, below] = scenery.skyOf(goal);
    stage.style.setProperty("--above", above);
    stage.style.setProperty("--below", below);
    const closing = seen.animate([{ opacity: getComputedStyle(seen).opacity }, { opacity: 0 }], { duration: 200, fill: "forwards", easing: "ease-in" });
    await Promise.all([closing.finished, scenery.ready(goal)]);
    // Somebody may have asked for another place meanwhile. The last one counts.
    if (gone || mine !== asked) return closing.cancel();
    const way = road.find(({ kind, place: of }) => kind === "walk" && of === goal);
    walk(goalOf(goal), 1500);
    if (way && glide) glide.left = between(way.from, way.to, 0.62) - goalOf(goal);
    else glide = undefined;
    show();
    closing.cancel();
    await seen.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" }).finished;
    if (mine !== asked) return;
    stage.style.removeProperty("--above");
    stage.style.removeProperty("--below");
  }

  /** Somebody who stopped halfway is brought to the place they were walking to. Whoever stays somewhere gets the next pictures. */
  function later(time = PAUSE) {
    clearTimeout(settle);
    clearTimeout(rest);
    if (touching || glide || hand?.drags) return;
    settle = window.setTimeout(() => {
      if (touching || glide || hand?.drags || gone) return;
      const { stretch } = stretchAt(road, scrolled);
      if (stretch.kind !== "stay" && scrolled < length && !calm.matches) {
        const goal = forward ? startOf(road, stretch.place) : endOf(road, stretch.place - 1);
        return walk(goal, 500 + Math.min(1900, (Math.abs(goal - scrolled) / view.height) * 1300));
      }
      rest = window.setTimeout(() => onRest(place), REST - PAUSE);
    }, time);
  }

  /* ------------------------------------------------------------ arriving */

  /** The page grows from the picture that was pressed, so somebody walks into what they were looking at. */
  function arrive(departure: Departure | undefined) {
    if (calm.matches || scrolled > 0) return;
    const opening = words.all[0], [small, title, ...others] = [...opening.text.children, opening.foot] as HTMLElement[];
    const late = (elements: Element[], delay: number, duration: number) => elements.forEach((element) => element.animate([{ opacity: 0 }, { opacity: 1 }], { delay: delay * 1000, duration: duration * 1000, fill: "backwards", easing: "ease-in-out" }));
    entry = { since: performance.now() };
    if (departure) {
      const box = stage.getBoundingClientRect(), { box: pressed, words: left, from, pictures } = departure;
      entry.origin = { view: (from === "arch" ? archView : panoramaView)(pressed.width, pressed.height), x: pressed.left - box.left, y: box.bottom - pressed.bottom };
      entry.arch = from === "arch";
      // The same pictures were on the page before, perhaps smaller. They are there at once.
      world.querySelector<HTMLElement>("[data-scene='0']")!.dataset.ready = "now";
      for (const image of world.querySelectorAll<HTMLImageElement>("[data-scene='0'] img")) {
        const file = pictures?.get(nameOf(image));
        image.decoding = "sync";
        if (!file || image.complete) continue;
        image.style.background = `url("${file}") 0 0 / 100% 100%`;
        image.addEventListener("load", () => image.style.removeProperty("background"), { once: true });
      }
      late([...stage.querySelectorAll("nav")], GROW * 0.7, 0.7);
      if (left) {
        // The words on Home become the words of this page. They come from below the place that is cut out for a text.
        const size = left.size / parseFloat(getComputedStyle(title).fontSize);
        opening.frame.animate([{ overflow: "visible" }, { overflow: "visible" }], GROW * 700);
        late([small], 0, GROW * 0.5);
        for (const [element, old, scale] of [[small, left.over, 1], [title, left.title, size]] as const) {
          const own = element.getBoundingClientRect();
          element.animate([{ transformOrigin: "0 0", transform: `translate(${old.left - own.left}px, ${old.top - own.top}px) scale(${scale})` }, { transformOrigin: "0 0", transform: "none" }], { duration: GROW * 1000, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
        }
      } else late([small, title], GROW * 0.45, GROW * 0.55);
      late(others, GROW * 0.7, 0.7);
      scenery.fit(view, entry.origin);
    } else {
      late([small, title], 0.1, 0.7);
      late(others, 0.35, 0.75);
    }
    show();
    wake();
  }

  function entering(now: number) {
    if (!entry) return { grown: 1, open: 1 };
    const time = (now - entry.since) / 1000;
    if (!entry.origin) return { grown: 1, open: ease(0.2, 1.4, time) };
    return { grown: both(clamp(time / GROW)), open: entry.arch ? 1 : ease(GROW * 0.75, GROW * 0.75 + 1.15, time) };
  }

  /* ---------------------------------------------- what somebody does here */

  const listen = <Name extends keyof HTMLElementEventMap>(target: EventTarget, name: Name, heard: (event: HTMLElementEventMap[Name]) => void, options?: AddEventListenerOptions) =>
    target.addEventListener(name, heard as EventListener, { signal: off.signal, ...options });

  listen(window, "scroll", () => {
    if (scrollY !== known) forward = scrollY > known;
    known = scrollY;
    wake();
    later();
  }, { passive: true });
  listen(window, "touchstart", () => {
    touching = true;
    fresh = 0;
  }, { passive: true });
  const lift = () => {
    touching = false;
    later(LIFT);
  };
  listen(window, "touchend", lift, { passive: true });
  listen(window, "touchcancel", lift, { passive: true });

  /*
   * Sideways. A finger or a held mouse draws the land across, and letting go leads to the next place. The words can still be
   * marked with a mouse.
   */
  listen(stage, "pointerdown", (event) => {
    const { isPrimary, button, pointerType, target, pointerId: id, clientX: x, clientY: y } = event;
    if (!isPrimary || button !== 0 || (target as Element).closest(pointerType === "mouse" ? "nav, a, button, [data-words] :is(p, h1, h2)" : "nav")) return;
    hand = { id, x, y, place, from: 0, drags: false, speed: 0, last: x, at: performance.now(), left: 0 };
  });
  listen(stage, "pointermove", (event) => {
    const { pointerType, pointerId, clientX, clientY } = event;
    if (pointerType === "mouse" && !hand && !calm.matches) {
      leanTo = clientX / view.width - 0.5;
      wake();
    }
    if (hand?.id !== pointerId) return;
    const dx = clientX - hand.x, dy = clientY - hand.y;
    if (!hand.drags) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        hand = undefined;
        return;
      }
      if (Math.abs(dx) < 9) return;
      clearTimeout(settle);
      onFold();
      hand.from = here();
      hand.left = hand.from - eased;
      hand.drags = true;
      hand.place = place;
      glide = entry = undefined;
      stage.setPointerCapture(pointerId);
      stage.toggleAttribute("data-held", true);
    }
    const now = performance.now();
    hand.speed = 0.7 * hand.speed + (0.3 * (clientX - hand.last)) / Math.max(1, now - hand.at);
    hand.last = clientX;
    hand.at = now;
    if (calm.matches) return;
    const next = hand.place + (dx < 0 ? 1 : -1);
    // Before the first scene and after the last one there is nowhere to go.
    if (next >= 0 && next <= last) hand.left = between(hand.from, goalOf(next), clamp(Math.abs(dx) / (view.width * 0.86))) - eased;
    wake();
  });
  const release = ({ type, pointerId, clientX }: PointerEvent) => {
    if (hand?.id !== pointerId) return;
    const { drags, x, speed, place: from, from: begun } = hand, dx = clientX - x;
    stage.removeAttribute("data-held");
    if (!drags) {
      hand = undefined;
      return;
    }
    dropped = performance.now();
    const far = type !== "pointercancel" && (Math.abs(dx) > view.width * 0.16 || (Math.abs(speed) > 0.4 && Math.sign(speed) === Math.sign(dx)));
    const to = clamp(from + (far ? -Math.sign(dx) : 0), 0, last), goal = to === from ? begun : goalOf(to);
    walk(goal, to === from ? 600 : Math.max(700, 1700 * Math.min(1, Math.abs(goal - here()) / (view.height * 1.4))), soft);
  };
  listen(stage, "pointerup", release);
  listen(stage, "pointercancel", release);
  listen(stage, "pointerleave", () => {
    leanTo = 0;
    wake();
  });
  listen(stage, "dragstart", (event) => event.preventDefault());

  /* A trackpad or a tilted wheel takes one step with each push. */
  let sum = 0, pushed = 0, locked = 0;
  listen(stage, "wheel", (event) => {
    const { shiftKey, ctrlKey, deltaX, deltaY, deltaMode, target } = event, across = shiftKey && !deltaX ? deltaY : deltaX;
    const row = (target as Element).closest("[data-row]");
    if (ctrlKey || !across || (!shiftKey && Math.abs(across) < Math.abs(deltaY) * 1.25) || (row && row.scrollWidth > row.clientWidth)) return;
    event.preventDefault();
    const now = performance.now();
    if (now - pushed > 170) sum = 0;
    pushed = now;
    if (now < locked) return;
    sum += across * (deltaMode === 1 ? 18 : 1);
    if (Math.abs(sum) < 38) return;
    const to = place + Math.sign(sum);
    if (to >= 0 && to <= last) go(to);
    sum = 0;
    locked = now + 1100;
  }, { passive: false });
  // Up and down is the page's own way. Somebody who takes the wheel has seen enough of the arrival.
  listen(window, "wheel", () => {
    fresh = 0;
  }, { passive: true });

  listen(document, "keydown", (event) => {
    const { key, altKey, ctrlKey, metaKey, defaultPrevented, target } = event, by = { ArrowRight: 1, ArrowLeft: -1 }[key];
    if (key === "Escape") onFold();
    if (!by || altKey || ctrlKey || metaKey || defaultPrevented || (target as Element).closest("input, textarea, select, dialog")) return;
    if (scrollY - top > length + view.height * 0.5) return;
    event.preventDefault();
    if (place + by >= 0 && place + by <= last) go(place + by);
  });

  // A link further down in a long text brings its own line into view.
  listen(stage, "focusin", ({ target }) => {
    const at = words.all.findIndex(({ element }) => element.contains(target as Element));
    if (at < 0 || !(target as Element).matches(":focus-visible")) return;
    const { element, frame: hole, text } = words.all[at];
    if (!text.contains(target as Element) || element.dataset.long === undefined) return;
    const low = (target as Element).getBoundingClientRect().bottom - text.getBoundingClientRect().top - hole.clientHeight + 40;
    if (view.tall) {
      if (element.dataset.open !== undefined || low < 40) return;
      onOpen(at);
      return (target as Element).scrollIntoView({ block: "nearest" });
    }
    hole.scrollTop = 0;
    jump(startOf(road, at) + view.height * 0.05 + clamp(low, 0, over[at]));
    wake();
  });

  const sizes = new ResizeObserver(() => {
    if (stage.clientWidth !== view?.width || Math.abs(stage.clientHeight - view.height) > 1) fit();
  });
  const sight = new IntersectionObserver((entries) => {
    const inSight = entries.at(-1)!.isIntersecting;
    world.toggleAttribute("data-live", inSight);
    if (inSight) {
      drawn = "";
      return wake();
    }
    // Out of sight the land is where the page is, and rests.
    glide = undefined;
    scrolled = eased = read();
    show();
  });

  world.toggleAttribute("data-live", true);
  fit(false);
  sizes.observe(stage);
  sight.observe(stage);
  calm.addEventListener("change", () => fit(), { signal: off.signal });
  void document.fonts.ready.then(() => (gone ? undefined : fit()));
  // The browser may still bring the page to where it was. The land is there at once then, and does not walk.
  fresh = performance.now() + 300;
  wake();
  // The first pictures come before all others.
  void scenery.ready(place).then(() => {
    if (!gone) onNear(place);
    return gone ? undefined : later();
  });

  return {
    go,
    arrive,
    /** To a point somebody has been at before. */
    back: (y: number) => {
      jump(y - top);
      show();
    },
    /** Straight to a place, for somebody whose address names it. */
    start: (at: number) => {
      jump(goalOf(at));
      show();
    },
    /** To the end of a long text. */
    readOn: (at: number) => walk(startOf(road, at) + view.height * 0.05 + over[at] + 2, 900),
    /** Other scenes are there now, or have gone. */
    refit: () => {
      scenery.fit(view, entry?.origin);
      show();
    },
    /** Whether a press that has just ended was a drag. It opens nothing then. */
    dragged: () => performance.now() - dropped < 120,
    /** Says how far down the page somebody was. */
    end: () => {
      gone = true;
      off.abort();
      sizes.disconnect();
      sight.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      clearTimeout(rest);
      world.removeAttribute("data-live");
      return known;
    }
  };
}

export type Walker = ReturnType<typeof setOut>;
