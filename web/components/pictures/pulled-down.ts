import { landing } from "@/components/movement/landing";

type Hand = {
  /** How far the finger has pulled, in parts of the height of what it pulls. */
  pull: (by: number) => void;
  /** Let go, far or fast enough to put it away or not. */
  leave: (away: boolean) => void;
};

/** Pixels a finger moves before it is clear what it wants. */
const TOUCHED = 8;
/** Milliseconds. Whoever holds still before letting go does not throw. */
const STILL = 80;

/** Whether somebody has made the page larger with two fingers. */
export const isEnlarged = () => (visualViewport?.scale ?? 1) > 1.02;

/**
 * A finger that pulls something down puts it away, as everywhere on a phone. The element needs `touch-action: pan-x`: then
 * the browser says nothing here about a finger that goes sideways, and scrolls by itself.
 */
export function pulledDown(element: HTMLElement, hand: Hand, signal: AbortSignal) {
  let start: { x: number; y: number; high: number } | undefined;
  let last: { from: number; by: number; time: number; speed: number } | undefined;
  const on = (type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", react: (event: PointerEvent) => void) => element.addEventListener(type, react, { signal });

  const leave = (away: boolean) => {
    if (last) hand.leave(away);
    start = last = undefined;
  };
  on("pointerdown", ({ isPrimary, pointerType, clientX: x, clientY: y }) => {
    // A second finger makes it larger, and then one finger moves around in it.
    if (!isPrimary) return leave(false);
    start = pointerType === "touch" && !isEnlarged() ? { x, y, high: element.clientHeight } : undefined;
  });
  on("pointermove", ({ clientX: x, clientY: y, timeStamp: time }) => {
    if (!start) return;
    const down = y - start.y;
    if (!last) {
      if (Math.hypot(x - start.x, down) < TOUCHED) return;
      if (down < Math.abs(x - start.x)) return void (start = undefined);
      last = { from: y, by: 0, time, speed: 0 };
    }
    const by = Math.max(0, y - last.from) / start.high;
    if (time > last.time) last.speed = ((by - last.by) / (time - last.time)) * 1000;
    last.by = by;
    last.time = time;
    hand.pull(by);
  });
  on("pointerup", ({ timeStamp: time }) => leave(Boolean(last) && landing(last!.by, time - last!.time > STILL ? 0 : last!.speed) > 0));
  on("pointercancel", () => leave(false));
}
