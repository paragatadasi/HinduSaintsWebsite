import type { PageGround } from "@/lib/library/schema";
import sea from "./sea.module.css";
import stars from "./stars.module.css";

/**
 * Where a web of lives can hang. A world is a picture, the ground its words stand on, and a stylesheet that says how a
 * thread and a face are lit there. Everything that moves is in sky.tsx and knows nothing about it, so another world is
 * one more line here. Which ones stay is still to be decided, together with those of "Sit with me" (docs/decisions.md).
 */
export const WORLDS = {
  stars: { ground: "teal", picture: "/art/scenes/stars.webp", light: stars.world },
  sea: { ground: "night", picture: "/art/scenes/night-sea.webp", light: sea.world }
} as const satisfies Record<string, { ground: PageGround; picture: `/art/${string}`; light: string }>;

export type World = keyof typeof WORLDS;
