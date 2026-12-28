/** Parts of a card. Whoever pulls the deck further than this turns it. */
const ENOUGH = 0.16;
/** Cards a second. Whoever is faster than this turns it too, however short the way was. */
const FLICK = 1;

/**
 * How many cards further a deck comes to rest that was pulled by `moved` cards and let go at `speed` cards a second. A
 * card flies on for `flight` seconds. Pulling back at the end takes the turn back.
 */
export function landing(moved: number, speed = 0, flight = 0) {
  const by = Math.round(moved + speed * flight);
  const way = Math.sign(moved);
  if (Math.abs(speed) > FLICK) return Math.sign(speed) === way ? by || way : 0;
  return by || (Math.abs(moved) > ENOUGH ? way : 0);
}
