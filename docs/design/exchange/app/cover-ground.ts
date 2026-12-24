/**
 * Which colour a saint's cover is printed on, read from the portrait itself. The entrance app decides with the same
 * rule (kiosk/…/image/Cover.kt), so a saint has the same cover on the wall and on the web.
 *
 * Give it the square around the face, sampled down to 25 × 25 pixels, as RGB bytes:
 *
 *   const { data } = await sharp(face).resize(25, 25, { kernel: "nearest" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
 *   const { ground, toned } = coverGround(data, 25, lot);
 *
 * `lot` is any number that stays the same for the same picture. It decides where the picture has no colour to go by.
 */
export const GROUNDS = { parchment: "#EFDCBC", oxblood: "#71271C", teal: "#0D3537", forest: "#0F392F", night: "#122B49" } as const;
export type Ground = keyof typeof GROUNDS;

const DARK: Ground[] = ["oxblood", "teal", "forest", "night"];

export function coverGround(rgb: Uint8Array, side: number, lot: number): { ground: Ground; toned: boolean } {
  const pixels = Array.from({ length: side * side }, (_, index) => ({
    x: (index % side) / side,
    y: Math.floor(index / side) / side,
    ...oklab(rgb[index * 3], rgb[index * 3 + 1], rgb[index * 3 + 2])
  }));
  const edges = pixels.filter(({ x, y }) => (x < 0.125 || x >= 0.875 || y < 0.083) && y < 0.8);
  const crown = pixels.filter(({ x, y }) => y < 0.1 && x > 0.3 && x < 0.7);

  // A photograph without colour, or toned in one, has all its colours on a short straight line.
  const middle = { a: mean(pixels.map((p) => p.a)), b: mean(pixels.map((p) => p.b)) };
  const aa = mean(pixels.map((p) => (p.a - middle.a) ** 2));
  const bb = mean(pixels.map((p) => (p.b - middle.b) ** 2));
  const ab = mean(pixels.map((p) => (p.a - middle.a) * (p.b - middle.b)));
  const spread = Math.sqrt(aa + bb);
  const narrow = Math.sqrt(Math.max(0, (aa + bb) / 2 - Math.sqrt(Math.max(0, (aa + bb) ** 2 / 4 - (aa * bb - ab ** 2)))));
  const toned = spread < 0.02 || (spread < 0.0275 && narrow < 0.005);

  const brightness = median(edges.map((p) => p.l));
  // Dark hair that reaches the upper edge cannot fade into light paper, unless it is cut out on white.
  const covered = median(crown.map((p) => p.l)) < 0.42 && brightness < 0.88;
  const a = mean(edges.map((p) => p.a));
  const b = mean(edges.map((p) => p.b));
  const strength = Math.hypot(a, b);
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const any = DARK[lot % DARK.length];

  const ground: Ground =
    brightness > 0.66 && !covered ? "parchment"
    : toned || strength < 0.022 ? any
    : hue < 80 || hue > 330 ? (brightness < 0.42 && strength < 0.045 ? any : "oxblood")
    : hue < 170 ? "forest"
    : hue < 232 ? "teal"
    : "night";
  return { ground, toned };
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const median = (values: number[]) => [...values].sort((left, right) => left - right)[Math.floor(values.length / 2)];

function oklab(red: number, green: number, blue: number) {
  const [r, g, b] = [red, green, blue].map((value) => value / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  };
}
