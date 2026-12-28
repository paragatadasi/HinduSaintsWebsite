import type { Way } from "@/components/landscape/way-in";
import lotus from "./lotus.module.css";

/** Slower at the end, for what comes up from below. */
const RISES = "cubic-bezier(0.2, 0.75, 0.25, 1)";
const OPENS = "cubic-bezier(0.35, 0.2, 0.25, 1)";

/**
 * A petal stands on the water as a bud, and the bud opens: into a half-open lotus, and further into an open one where somebody
 * has that. The three are the painted flowers of the pond, each begun as wide as the one before. A stage stays whole behind the
 * next until that covers it, so the flower is never thin. `lands` is when the petal comes down.
 */
export function bloom(flower: HTMLElement, pond: ParentNode, lands: number, onPage: Way["onPage"]) {
  const { form, hue } = flower.dataset, one = (name: string) => flower.querySelector<HTMLElement>(`.${name}`)!, stages = one(lotus.flower), opens = lands + 20;
  const leaf = flower.querySelector(`.${lotus.leaf}`);
  // The leaf comes up first, to receive it.
  if (leaf) onPage(leaf, [{ opacity: 0, scale: "0.3" }, { opacity: 1, offset: 0.45 }, {}], { duration: 950, delay: lands - 560, easing: RISES });
  onPage(one(lotus.glow), [{ opacity: 0, scale: "0.4" }, { opacity: 0.8, offset: 0.45 }, {}], { duration: 1100, delay: lands - 120, easing: "ease-in-out" });
  onPage(stages, [{ opacity: 0 }, {}], { duration: 110, delay: lands - 120 });
  if (form === "bud") return;

  /** A stage this lotus does not keep. It is painted somewhere else on the pond, and is gone once the next one is there. */
  const passing = (stage: "bud" | "half", frames: Keyframe[], timing: Parameters<Way["onPage"]>[2]) => {
    const painted = pond.querySelector(`[data-form="${stage}"][data-hue="${hue}"] .${lotus.flower} > :first-child`)?.cloneNode(true) as HTMLElement | undefined;
    if (!painted) return;
    Object.assign(painted.style, { opacity: "0", transition: "none" });
    stages.prepend(painted);
    const leave = () => painted.remove();
    onPage(painted, frames, timing).finished.then(leave, leave);
  };
  if (form === "open") {
    passing("half", [
      { opacity: 0, scale: "0.55 0.98", easing: "cubic-bezier(0.45, 0.15, 0.7, 0.8)" },
      { opacity: 1, offset: 0.14 },
      { opacity: 1, scale: "1", offset: 0.53, easing: "ease-in-out" },
      { opacity: 1, scale: "1.18 0.82", offset: 0.91 },
      { opacity: 0, scale: "1.24 0.76" }
    ], { duration: 860, delay: opens });
    onPage(one(lotus.opened), [{ opacity: 0, scale: "0.54 0.82" }, { opacity: 1, offset: 0.3 }, {}], { duration: 900, delay: opens + 400, easing: OPENS });
  } else onPage(stages.firstElementChild!, [{ opacity: 0, scale: "0.55 0.98" }, { opacity: 1, offset: 0.26 }, {}], { duration: 900, delay: opens, easing: OPENS });
  passing("bud", [{ opacity: 1, scale: "1" }, { opacity: 1, scale: "1.3 0.98", offset: 0.92 }, { opacity: 0, scale: "1.35 0.97" }], { duration: 420, delay: lands - 120, easing: "ease-in" });
}
