/** The same numbers every time, so a page that was built once looks the same on every device. */
export function seeded(seed = 51378) {
  let state = seed;
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}
