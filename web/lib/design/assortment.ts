/**
 * Posters in a row that looks well mixed. The ground of a poster is the tag for its main colour: neighbours never share
 * one, and colours that look alike keep apart wherever they can. Apart from that, everybody stays as near as possible to
 * the place they came in. The row is endless, so the last poster is a neighbour of the first.
 */
import type { Picture, PosterGround } from "@/lib/library/schema";

/** What the eye sees from afar. Two colours that have a word in common look alike. */
const LOOKS: Record<PosterGround, string[]> = {
  parchment: ["pale"],
  blush: ["pale", "red"],
  marigold: ["orange", "yellow"],
  clay: ["orange", "brown"],
  vermilion: ["orange", "red"],
  rose: ["red", "purple"],
  plum: ["purple", "dark"],
  indigo: ["blue", "dark"],
  sky: ["blue", "pale"],
  petrol: ["blue", "green"],
  forest: ["green", "dark"],
  celadon: ["green", "pale"]
};
const alike = (one: PosterGround, other: PosterGround) => LOOKS[one].some((word) => LOOKS[other].includes(word));

/** What disturbs: the same colour beside it, one that looks alike, the same colour two places on, and each place somebody moved. */
const [SAME, RELATED, NEAR, MOVED] = [10_000, 1_000, 100, 1];

export function assorted<T extends { ground: PosterGround }>(posters: T[]): T[] {
  const count = posters.length;
  const disturbance = (row: number[]) => row.reduce((sum, came, place) => {
    const [here, next, after] = [0, 1, 2].map((on) => posters[row[(place + on) % count]].ground);
    return sum + (here === next ? SAME : alike(here, next) ? RELATED : 0) + (here === after ? NEAR : 0) + MOVED * Math.abs(came - place);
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

/** The same, but it still begins with the first one. The row is endless, so everybody keeps the neighbours they have. */
export function mixedFrom<T extends { ground: PosterGround }>(posters: T[]): T[] {
  const row = assorted(posters), first = row.indexOf(posters[0]);
  return [...row.slice(first), ...row.slice(0, first)];
}

/** Where a row begins that lies open to both sides: at the card in the middle, so there is as much before it as after it. */
export const middleOf = (count: number) => Math.floor((count - 1) / 2);

/** The same endless row, turned until `one` stands in the middle. Everybody keeps the neighbours they have. */
export function centredOn<T>(one: T, row: T[]): T[] {
  const turned = row.indexOf(one) - middleOf(row.length);
  return [...row.slice(turned), ...row.slice(0, turned)];
}

/**
 * The first few of many, in the order they came. Only who looks like the neighbour lets the next one go first. And one of them
 * shows somebody, so no row says only "a brick, a cloth, a moon": if nobody has come by then, the last place is for a face.
 */
export function firstFew<T extends { ground: PosterGround; picture: Pick<Picture, "kind"> }>(posters: T[], most: number): T[] {
  const showsSomebody = ({ picture: { kind } }: T) => kind !== "scene";
  const row: T[] = [];
  const left = [...posters];
  while (left.length && row.length < most) {
    const last = row.at(-1);
    const faces = row.length < most - 1 || row.some(showsSomebody) ? [] : left.filter(showsSomebody);
    const choice = faces.length ? faces : left;
    const next = choice.find(({ ground }) => !last || !alike(ground, last.ground)) ?? choice[0];
    row.push(...left.splice(left.indexOf(next), 1));
  }
  return row;
}
