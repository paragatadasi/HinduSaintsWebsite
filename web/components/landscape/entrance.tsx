import clsx from "clsx";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import { above, floatingLights } from "@/components/water/floating";
import { Lights } from "@/components/water/lights";
import { groundAt } from "@/lib/design/day";
import { standsAt, sunStandsAt, type Standing } from "@/lib/design/entrance";
import { hasGuest, HOURS, sceneAt, type Layer } from "@/lib/design/landscape";
import { vars } from "@/lib/design/vars";
import { getArt } from "@/lib/library";
import type { Entrance as EntranceRecord } from "@/lib/library/records";
import { Breeze } from "./breeze";
import { Enter } from "./enter";
import styles from "./entrance.module.css";
import { Land } from "./land";
import { Cuts, Night, Orb, Stars } from "./marks";

/**
 * The way into an experience from a page about something else: its painted land as wide as the page, with its name, a line and
 * what a touch does. It is the panorama of Home at one hour, or the painting of a room. A page has one at most
 * (lib/library/doors.ts), and brings the band around it.
 */
export function Entrance({ of: { href, over, title, line, action, land } }: { of: EntranceRecord }) {
  const hour = typeof land === "string" ? land : undefined;
  return (
    <div className={clsx(styles.entrance, hour ? BESIDE[hour] : styles.room)} data-ground={hour ? groundAt(HOURS.indexOf(hour)) : "teal"} data-entrance>
      {typeof land === "string" ? <Hour of={land} /> : <Painting of={land} />}
      <div className={styles.words}>
        <p className={`type-lead ${styles.over}`} data-over><em>{over}</em></p>
        <h2 className={`type-hero ${styles.title}`}><Lean>{title}</Lean></h2>
        {line && <p className={styles.line}>{line}</p>}
        <Enter href={href} grows={hour && hasGuest(hour) ? hour : undefined}>{action}</Enter>
      </div>
    </div>
  );
}

/** What comes down on the right side of an hour, and how much room it leaves for the words. */
const BESIDE: Record<(typeof HOURS)[number], string | undefined> = { ashtavinayak: styles.besideTree, "lotus-pond": undefined, "twelve-forests": styles.besidePeacock, constellation: styles.besideLeaves };

/** One hour of the painted day. Everything has its place in the stylesheet, so nothing is measured and nothing jumps. */
export async function Hour({ of: name }: { of: (typeof HOURS)[number] }) {
  const { layers, sky: [high, low], orb, sun } = sceneAt(name);
  const [night, ...pictures] = await Promise.all([getArt("/art/sky/night.webp"), ...layers.map(({ src }) => getArt(src))]);
  return (
    <Breeze className={clsx(styles.land, name === "constellation" && styles.night)} style={vars({ "--above": high, "--below": low, ...placed(sunStandsAt(sun, true), sunStandsAt(sun, false)) })}>
      {name === "constellation" && <Night of={night} />}
      <Cuts />
      {name === "constellation" && <Stars />}
      <Orb ink={orb} />
      {layers.map((layer, index) => <Land key={layer.src} layer={layer} picture={pictures[index]} sizes={sizesOf(layer)} place={placed(standsAt(layer, true), standsAt(layer, false))} />)}
    </Breeze>
  );
}

/** Where something stands in an upright window and in a wide one. A drawing for only one of them is not there in the other. */
const placed = (tall?: Standing, wide?: Standing) => ({
  "--tall-there": tall ? undefined : "none", "--tall-left": tall?.left, "--tall-foot": tall?.foot, "--tall-wide": tall?.wide, "--tall-high": tall?.high,
  "--there": wide ? undefined : "none", "--left": wide?.left, "--foot": wide?.foot, "--wide": wide?.wide, "--high": wide?.high
});

/** The same widths as on Home (app/_home/day.tsx), so a picture that was seen there is here at once. */
const sizesOf = ({ strip, stand, w = 0 }: Layer) => (strip ? "(width < 720px) 220vw, 120vw" : stand ? "118vw" : `(width < 720px) ${Math.round(w * 1.06)}vw, ${Math.round(w * 0.5)}vw`);

/** A room to sit in, after dark. Its lamp burns, and small lights rise over the water. A phone shows the part with the lamp and whoever sits there. */
const Painting = ({ of: { painting, lamp, figure } }: { of: Exclude<EntranceRecord["land"], string> }) => (
  <Breeze className={styles.land}>
    <span className={styles.sheet} style={vars({ "--middle": (lamp.x + figure.x + figure.width / 2) / 200 })} data-land>
      <span>
        <Picture of={painting} fill sizes="(width < 720px) max(47.5rem, 26rem + 87vw), max(100vw, 63rem)" decorative />
        <span className={styles.lamp} style={vars({ "--x": lamp.x, "--y": lamp.y })} />
        <Lights of={floatingLights(20, above(figure))} />
      </span>
    </span>
    <span className={styles.shade} />
  </Breeze>
);
