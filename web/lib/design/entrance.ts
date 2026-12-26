/**
 * A landscape of the painted day in a window that nobody measures (components/landscape/entrance.tsx). It stands in the middle
 * of a page and is right before any script runs, so its places are lengths of a stylesheet: 1cqw and 1cqh are a hundredth of
 * the width and of the height of that window. A test compares them with poseIn(), which says the same in pixels.
 */
import { orbIn, panoramaView, type Layer } from "./landscape";

export type Standing = { left: string; foot: string; wide: string; high?: string };

const round = (value: number) => Number(value.toFixed(3));
const across = (part: number) => `${round(part)}cqw`;
const up = (part: number) => `${round(part)}cqh`;

/** An upright window as on a phone, and a wide one. The middle of the scene is in hundredths of the width, the unit in hundredths of the height. */
function shapeOf(tall: boolean) {
  const view = panoramaView(tall ? 100 : 1000, 100);
  return { ...view, middle: (100 * view.centre) / view.width };
}

/** Where a layer stands at its own hour. Nothing comes back for a drawing that belongs to a window of the other shape. */
export function standsAt(layer: Layer, tall: boolean): Standing | undefined {
  if (layer.only && (layer.only === "tall") !== tall) return undefined;
  const { unit, middle } = shapeOf(tall), { strip, edge, life, stand, shape = 1, hold = 0, w = 0, x = 0, b = 0, h } = { ...layer, ...(tall && layer.tall) };
  if (stand) {
    const wide = `min(${up((100 * stand.high) / shape)}, ${across(100 * (stand.wide ?? 9))})`;
    return { left: `calc(100cqw - ${round(1 - stand.over)} * ${wide})`, foot: `calc(100cqh - ${round(shape * (1 - stand.top))} * ${wide})`, wide };
  }
  if (strip) {
    const wide = `max(120cqw + ${up(2 * Math.abs(x) * unit)}, ${up(w * unit)})`;
    return { left: `max(50cqw + ${up(x * unit)} - ${tall ? 0.62 : 0.5} * ${wide}, 100cqw - 0.92 * ${wide})`, foot: `calc(${up(b * unit)} - ${hold} * max(0cqw, 120cqw - ${up(240 * unit)}))`, wide };
  }
  const left = `${across(middle)} + ${up((x - w / 2) * unit)}`;
  return {
    left: life === "float" ? `max(${left}, 100cqw - ${up(0.95 * w * unit)})` : edge ? `calc(100cqw + ${up((x - w) * unit)})` : `calc(${left})`,
    foot: up(b * unit), wide: up(w * unit), high: h ? up(h * unit) : undefined
  };
}

/** The same for the sun. */
export function sunStandsAt(sun: number[], tall: boolean): Standing {
  const { middle, ...view } = shapeOf(tall), { x, y, size } = orbIn(sun, { ...view, centre: 0 });
  return { left: `calc(${across(middle)} + ${up(x - size / 2)})`, foot: up(y - size / 2), wide: up(size) };
}
