/** The painted water of the pond, for a window that is wider than high and for any other. Only one of them is ever loaded. */
export const PAINTED = {
  wide: { src: "/art/pond/water-wide.webp", sizes: "max(100vw, 160vh)", media: "(width >= 720px) and (orientation: landscape)" },
  tall: { src: "/art/pond/water-tall.webp", sizes: "110vw", media: "not all and (width >= 720px) and (orientation: landscape)" }
} as const;

/**
 * What the way into the pond is made of (app/experiences/lotus-pond/arrival.ts): the land of the print on Home, and its lotus
 * taken apart into the blossom, everything below it, and one petal after another. They move, so nobody counts their dots.
 */
export const PRINT = {
  far: { src: "/art/land/day-far.webp", sizes: "(width < 720px) 220vw, 120vw" },
  water: { src: "/art/land/day-water.webp", sizes: "(width < 720px) 220vw, 120vw" },
  stem: { src: "/art/land/day-lotus-stem.webp", sizes: "(width < 720px) 50vw, 22vw" },
  blossom: { src: "/art/land/day-lotus-blossom.webp", sizes: "(width < 720px) 60vw, 28vw" },
  petals: { src: "/art/land/day-lotus-petals.webp", sizes: "(width < 720px) 100vw, (min-resolution: 1.5dppx) 41vw, 75vw" }
} as const;
export type Print = keyof typeof PRINT;
