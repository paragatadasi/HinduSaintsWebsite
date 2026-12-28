/**
 * Everybody's cover in one fan, as in the museum. Somebody chose who greets: they lie around the front, so the fan always
 * opens alike. Everybody else lies behind them by chance, and so nobody knows whom the sun finds a few cards further on.
 */
import type { Ground } from "@/lib/library/schema";

/** As many as can be seen on each side of the one in front, and one more. */
export const SIDE = 3;

/** The first three of those who greet lie in front and after it, the next three before it, and whoever is left over behind the first. */
export const layOut = <Card>(greeting: Card[], everybody: Card[]): Card[] =>
  [...greeting.slice(0, SIDE), ...greeting.slice(2 * SIDE), ...everybody.filter((one) => !greeting.includes(one)), ...greeting.slice(SIDE, 2 * SIDE)];

/** The fan with everybody else in an order of chance. Two covers of the same colour never lie side by side as long as there is another place. */
export function shuffled<Card extends { ground: Ground }>(fan: Card[], chance = Math.random): Card[] {
  const greets = fan.slice(0, SIDE + 1);
  const row = fan.slice(-SIDE);
  const waiting = fan.slice(SIDE + 1, -SIDE);
  // One after the other goes to any place between two other colours. Whoever finds none waits until there are more.
  for (let passed = 0; waiting.length; ) {
    const card = waiting.shift()!;
    const places = [...Array(row.length - SIDE + 1).keys()];
    const good = places.filter((place) => (place ? row[place - 1] : greets.at(-1)!).ground !== card.ground && row[place].ground !== card.ground);
    if (!good.length && passed < waiting.length) {
      waiting.push(card);
      passed += 1;
      continue;
    }
    const free = good.length ? good : places;
    row.splice(free[Math.floor(chance() * free.length)], 0, card);
    passed = 0;
  }
  return [...greets, ...row];
}
