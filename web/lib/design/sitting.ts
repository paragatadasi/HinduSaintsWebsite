import type { Ground } from "@/lib/library/schema";

/**
 * Where somebody sits. How sitting works is in room.tsx and knows nothing of this, so another world, the cave or the
 * original paintings, changes this file and nothing else.
 */
export type World = {
  /** What the painting fades into below the words. */
  ground: Ground;
  /** The same place at different times. Where there are several, they have names and somebody can choose. */
  scenes: Scene[];
  /** What the eye rests on, as a fraction of the picture's width: the light on the water, or the saint. */
  rest: number;
  /** The saint sits in the painting. Nobody else needs a portrait there. */
  present?: true;
  /** The painting that leads here from the profile, where it stands beside words and not behind them. */
  door: `/art/${string}`;
};

type Scene = {
  name: string;
  picture: `/art/${string}`;
  /** The sun, the moon, a lamp: whatever gives light, as fractions of the picture. */
  lights: Array<{ x: number; y: number }>;
  /** How much shade words need on it, up to 1. By day more than at night. */
  shade: number;
};

const RIVER: World = {
  ground: "teal",
  scenes: [{ name: "Night", picture: "/art/scenes/sitting-river-wash.webp", lights: [{ x: 0.256, y: 0.105 }, { x: 0.844, y: 0.46 }], shade: 0.84 }],
  rest: 0.256,
  door: "/art/scenes/sitting-river-painting.webp"
};

/** Whoever has a place of their own. Everybody else is met by the river. */
const WORLDS: Record<string, World> = {
  "sri-shirdi-sai-baba": {
    ground: "teal",
    scenes: [
      { name: "Dawn", picture: "/art/scenes/sitting-dawn-wash.webp", lights: [{ x: 0.284, y: 0.43 }], shade: 0.95 },
      { name: "Dusk", picture: "/art/scenes/sitting-dusk-wash.webp", lights: [{ x: 0.288, y: 0.45 }], shade: 0.95 },
      { name: "Night", picture: "/art/scenes/sitting-night-wash.webp", lights: [{ x: 0.243, y: 0.126 }], shade: 0.92 }
    ],
    rest: 0.78,
    present: true,
    door: "/art/scenes/sitting-night-painting.webp"
  }
};

export const worldOf = (slug: string) => WORLDS[slug] ?? RIVER;
