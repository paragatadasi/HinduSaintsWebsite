import type { Ground, Pigment } from "@/lib/library/schema";

/**
 * What a pilgrimage looks like. How somebody walks through it is in app/experiences/[slug]/walk.tsx and knows nothing of
 * this, so another world, such as a lotus wash for the Twelve Forests, changes this file and the pictures its stops name.
 */
export type World = {
  /** The pigment its pictures are painted on. They end where the ground goes on (styles/tokens.css). */
  ground: Ground | Pigment;
  /** How wide whatever can be entered is in the opening picture, as a fraction of it. */
  sign: number;
  /** Leaves and flowers above the words of each stop. */
  blossom?: `/art/${string}`;
  /** How much closer than it was painted somebody comes to the last picture. */
  closer?: number;
};

const WORLDS: Record<string, World> = {
  ashtavinayak: { ground: "terracotta", sign: 0.115, blossom: "/art/ashtavinayak/blossom.webp", closer: 1.3 },
  "twelve-forests": { ground: "madder", sign: 0.088, blossom: "/art/twelve-forests/blossom.webp" }
};

export const worldOf = (slug: string): World => WORLDS[slug] ?? { ground: "forest", sign: 0.1 };
