import { Land } from "@/components/landscape/land";
import { Cuts, Night, Orb, STAR, Stars } from "@/components/landscape/marks";
import { NIGHT } from "@/components/sky/scene";
import { BEFORE_LIGHT, LAYERS, SKY, SUNS } from "@/lib/design/day";
import { seeded } from "@/lib/design/chance";
import type { Layer } from "@/lib/design/landscape";
import { vars } from "@/lib/design/vars";
import { getArt } from "@/lib/library";
import styles from "./day.module.css";

/**
 * Everything the panorama is painted with, once, in the order it lies on the stage. Only the first sky can be seen until the
 * script has measured the window (stage.ts), so nothing ever stands in the wrong place.
 */
export async function Day() {
  const [night, ...pictures] = await Promise.all([getArt(NIGHT), ...LAYERS.map(({ src }) => getArt(src))]);
  const lands = LAYERS.map((layer, index) => <Land key={layer.src} layer={layer} picture={pictures[index]} sizes={sizesOf(layer)} />);
  return (
    <div className={styles.stage} data-stage aria-hidden>
      {SKY.map(({ above, below }, index) => <span key={index} className={styles.sky} style={vars({ "--above": above, "--below": below })} data-sky />)}
      <Night of={night} />
      <Cuts />
      <Stars />
      <Thread />
      {SUNS.map((ink) => <Orb key={ink} ink={ink} />)}
      <Orb moon />
      <span className={styles.birds} data-birds><span className={styles.flock}>{BIRDS.map(([x, y], index) => (
        <svg key={x} viewBox="0 -5 27 8" style={vars({ "--x": `${x / 2}%`, "--y": `${y / 0.8}%`, "--ahead": `${-0.27 * index}s` })}><path d="M0 0q7-7 13 0q6-7 14-1" /></svg>
      ))}</span></span>
      {lands.slice(0, BEFORE_LIGHT)}
      <Shine ink={styles.pale} />
      <Shine ink={styles.red} />
      {lands.slice(BEFORE_LIGHT)}
    </div>
  );
}

/** How wide a layer is shown, on a phone and on a laptop. Whatever is wider than the window counts with all of its width. */
const sizesOf = ({ strip, stand, w = 0 }: Layer) => (strip ? "(width < 720px) 220vw, 120vw" : stand ? "118vw" : `(width < 720px) ${Math.round(w * 1.06)}vw, ${Math.round(w * 0.5)}vw`);

const BIRDS = [[8, 40], [36, 26], [62, 44], [92, 18], [116, 38], [150, 28]];

/** Eight stars that belong together, and the thread between them. */
const MET = [[742, 300, 1.5], [838, 206, 1.2], [948, 262, 1.9], [1042, 150, 1.4], [1176, 212, 2.1], [1246, 336, 1.5], [1384, 268, 1.3], [1476, 372, 1.7]];
const Thread = () => (
  <span className={styles.thread}>
    <span className={styles.met}>
      <span className={styles.wipe} data-thread>
        <svg viewBox="720 120 780 280">
          <path d={`M${MET.map(([x, y]) => `${x} ${y}`).join("L")}M948 262L1246 336M1042 150L838 206`} />
          {MET.map(([x, y, size]) => <path key={x} d={STAR} transform={`translate(${x} ${y}) scale(${size})`} data-star />)}
        </svg>
      </span>
    </span>
  </span>
);

const round = (value: number) => Math.round(value * 10) / 10;

/** Slivers of light on the water, the widest close to the eye. */
const SLIVERS = [0, 1, 2].map((third) => {
  const chance = seeded(9 + third);
  return Array.from({ length: 9 }, (_, index) => {
    const size = 46 + index * 13, wide = size * (0.5 + chance() * 0.7), thick = 3.2 + index * 0.5;
    const x = 100 - wide / 2 + (chance() - 0.5) * size * 0.5, y = 5 + index * 21 + third * 7;
    return `M${[x, y].map(round).join(" ")}l${[wide * 0.22, -thick * 0.6, wide * 0.4, thick * 0.2, wide * 0.38, thick * 0.5, -wide * 0.3, thick * 0.6, -wide * 0.34, thick * 0.1].map(round).join(" ")}Z`;
  }).join("");
});
const Shine = ({ ink }: { ink: string }) => (
  <span className={`${styles.shine} ${ink}`} data-shine>
    {SLIVERS.map((drawing, third) => <svg key={third} viewBox="0 0 200 200" preserveAspectRatio="none" style={vars({ "--ahead": `${-1.3 * third}s` })}><path d={drawing} /></svg>)}
  </span>
);
