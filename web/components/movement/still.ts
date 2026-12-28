/** Milliseconds without a step of the scroll. Between two strokes of a finger the page rests longer than that. */
const STILL = 160;

/**
 * Waits until the page rests. A phone needs all it has while somebody scrolls, so whatever is heavy and can wait begins
 * after that: a large scene that starts to move, or pictures for later, which have to be unpacked.
 */
export const whenStill = (signal: AbortSignal) => new Promise<void>((done) => {
  let timer = 0;
  const end = () => {
    clearTimeout(timer);
    removeEventListener("scroll", again);
    signal.removeEventListener("abort", end);
    done();
  };
  const again = () => {
    clearTimeout(timer);
    timer = window.setTimeout(end, STILL);
  };
  addEventListener("scroll", again, { passive: true });
  signal.addEventListener("abort", end);
  if (signal.aborted) end();
  else again();
});
