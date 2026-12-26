/** A screen with three dots for every point. Nobody sees the third one, so it gets the file for a little more than two. */
const FINE = "(min-resolution: 2.5dppx)";
const ENOUGH = 0.72;

/** On a very wide screen a rem is larger (styles/tokens.css). `sizes` does not know that. */
const WIDE = "(width >= 1800px)";
const LARGER = 1.25;

/**
 * Which file a browser loads for a picture. `sizes` says how wide it is shown: "(width < 720px) 100vw, 50vw". Where only
 * a part of the picture shows, the whole of it is `times` wider.
 */
export function widthsOf(sizes: string, times = 1) {
  const parts = sizes.split(/,(?![^(]*\))/).map((part) => /^(?:(\([^)]*\))\s+)?(.+)$/.exec(part.trim())!.slice(1));
  const say = (by: number, screen?: string) => parts.map(([when, width]) => {
    const wide = by === 1 ? width : `calc(${width} * ${Number(by.toFixed(2))})`;
    return [[screen, when].filter(Boolean).join(" and "), wide].filter(Boolean).join(" ");
  });
  const [when, width] = parts.at(-1)!;
  const wide = !when && width.endsWith("rem") ? [`${WIDE} calc(${width} * ${Number((times * LARGER).toFixed(2))})`] : [];
  return [...say(times * ENOUGH, FINE), ...wide, ...say(times)].join(", ");
}
