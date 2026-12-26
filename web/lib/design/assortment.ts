/**
 * Posters in a row that looks well mixed. The ground of a poster is the tag for its main colour: neighbours never share
 * one, and warm and cool colours take turns wherever they can. Apart from that, everybody stays as near as possible to
 * the place they came in. The row is endless, so the last poster is a neighbour of the first.
 */
import type { Ground } from "@/lib/library/schema";

const FAMILY: Record<Ground, "light" | "warm" | "cool"> = { parchment: "light", oxblood: "warm", ochre: "warm", teal: "cool", forest: "cool", night: "cool" };

/** What disturbs: the same colour beside it, a related one, the same colour two places on, and each place somebody moved. */
const [SAME, RELATED, NEAR, MOVED] = [10_000, 1_000, 100, 1];

export function assorted<T extends { ground: Ground }>(posters: T[]): T[] {
  const count = posters.length;
  const disturbance = (row: number[]) => row.reduce((sum, came, place) => {
    const [here, next, after] = [0, 1, 2].map((on) => posters[row[(place + on) % count]].ground);
    return sum + (here === next ? SAME : FAMILY[here] === FAMILY[next] ? RELATED : 0) + (here === after ? NEAR : 0) + MOVED * Math.abs(came - place);
  }, 0);

  // Two posters change places, or one moves elsewhere, for as long as that makes the row better.
  let row = posters.map((_, place) => place);
  if (count < 3) return posters;
  for (let least = disturbance(row), better = true; better; ) {
    better = false;
    for (let from = 0; from < count; from += 1) {
      for (let to = 0; to < count; to += 1) {
        if (from === to) continue;
        const swapped = row.with(from, row[to]).with(to, row[from]);
        const moved = row.toSpliced(from, 1).toSpliced(to, 0, row[from]);
        for (const next of [swapped, moved]) {
          const cost = disturbance(next);
          if (cost < least) [row, least, better] = [next, cost, true];
        }
      }
    }
  }
  return row.map((came) => posters[came]);
}
