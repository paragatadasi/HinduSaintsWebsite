/**
 * The colours of the grounds covers are printed on, and the inks that belong to them. styles/tokens.css holds the same
 * values for everything else (design.test.ts compares the two).
 *
 * A portrait with colours of its own keeps them, calmed and warmed until it belongs to its paper. A portrait without
 * colour is printed in the ink of its cover: shadows sink into the ground, light rises to cream. This is what makes one
 * family out of 254 very different pictures. The museum app prints with the same numbers (kiosk/…/image/Cover.kt).
 */
import type { Ground } from "@/lib/library/schema";

export const GROUND_COLOURS: Record<Ground, { surface: string; text: string }> = {
  parchment: { surface: "#efdcbc", text: "#2a1d14" },
  oxblood: { surface: "#71271c", text: "#f8ecd6" },
  ochre: { surface: "#9e4c27", text: "#fff5e0" },
  teal: { surface: "#0d3537", text: "#f8ecd6" },
  forest: { surface: "#0f392f", text: "#f8ecd6" },
  night: { surface: "#122b49", text: "#f8ecd6" }
};

/** The colour of the page itself. */
export const PAPER = "#fbf6eb";

export const GROUNDS = Object.keys(GROUND_COLOURS) as Ground[];

/** Paper is light, everything else is dark. */
export const isDark = (ground: Ground) => ground !== "parchment";

const LUMINANCE = [0.299, 0.587, 0.114];
const CALM = 0.86;
const WARM = [1, 0.975, 0.925];

/** A 4 × 5 matrix for feColorMatrix: the picture keeps its colours. */
export function inkMatrix(ground: Ground) {
  const paper = channels(GROUND_COLOURS[ground].surface);
  return matrix((row, column) => {
    const calmed = LUMINANCE_FOR_SATURATION[column] * (1 - CALM) + (row === column ? CALM : 0);
    const under = isDark(ground) ? 1 : 0.4 + (0.6 * paper[row]) / 239;
    return calmed * WARM[row] * under;
  }, () => 0);
}

/** The same for a portrait without colour: it is printed in one ink. */
export function toneMatrix(ground: Ground) {
  const { surface, text } = GROUND_COLOURS[ground];
  const [low, high] = isDark(ground) ? [channels(surface).map((value) => value * 0.72), channels(text)] : [channels(text), channels(surface)];
  const [black, white] = isDark(ground) ? [0.04, 0.92] : [0.02, 1];
  const slope = (row: number) => (high[row] - low[row]) / 255 / (white - black);
  return matrix((row, column) => LUMINANCE[column] * slope(row), (row) => low[row] / 255 - slope(row) * black);
}

/** Android's own weights for saturation, which differ slightly from those for luminance above. */
const LUMINANCE_FOR_SATURATION = [0.213, 0.715, 0.072];

function matrix(cell: (row: number, column: number) => number, offset: (row: number) => number) {
  const rows = [0, 1, 2].map((row) => [...[0, 1, 2].map((column) => cell(row, column)), 0, offset(row)]);
  return [...rows, [0, 0, 0, 1, 0]].map((row) => row.map((value) => Number(value.toFixed(4))).join(" ")).join("  ");
}

const channels = (hex: string) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
