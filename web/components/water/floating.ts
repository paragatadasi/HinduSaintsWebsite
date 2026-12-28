/** A light that rises over the water. Lengths are in percent of the picture it lies on, times in seconds. */
export type FloatingLight = {
  x: number;
  /** From where it rises, and how far, counted from the top. */
  from: number;
  to: number;
  /** How large its glow is, against a fingertip. */
  size: number;
  /** How long it takes, and how much of its way it has behind it when somebody comes. */
  life: number;
  gone: number;
  /** How far it goes to the side. */
  sway: number;
};

/** All the way, from below the lower edge to the upper one. */
const WHOLE = [103, 1] as const;

/**
 * Lights over the water: one in eight is near, three are midway, the others far off. They are scattered by a fixed throw, so
 * they never stand in rows and are the same on every visit. `within` says from where to where a light may rise that stands so
 * far across, and keeps them away from a face or from words.
 */
export function floatingLights(count: number, within: (x: number) => readonly [from: number, to: number] = () => WHOLE): FloatingLight[] {
  let seed = 41;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, place) => {
    const depth = place % 8 === 0 ? 0 : [2, 4, 7].includes(place % 8) ? 1 : 2;
    const x = ((place * 0.618034 + 0.32 * chance()) % 1) * 100;
    const [from, to] = within(x);
    return {
      x: rounded(x),
      from,
      to,
      size: rounded([1.7, 1.05, 0.6][depth] * (0.86 + (place % 5) * 0.07)),
      life: [64 + (place % 5) * 7, 80 + (place % 7) * 6, 104 + (place % 6) * 8][depth],
      gone: rounded(chance()),
      sway: [2, 1.4, 0.9][depth]
    };
  });
}

/** Lights keep to one side of a box, or rise above it. A box is in percent of the picture. */
export const above = ({ x: left, y: top, width }: { x: number; y: number; width: number }) => (x: number) =>
  x > left - 3 && x < left + width + 3 ? ([top - 3, 1] as const) : WHOLE;

const rounded = (value: number) => Number(value.toFixed(3));
