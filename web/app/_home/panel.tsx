import { Action } from "@/components/actions/action";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import type { Experience } from "@/lib/library";
import type { World } from "./panorama";
import styles from "./panorama.module.css";

/** The hour of the day decides about the sky, and about the ink that can be read on it. */
const SKIES: Record<string, Pick<World, "sky" | "ground">> = {
  Dawn: { sky: styles.dawn, ground: "parchment" },
  Dusk: { sky: styles.dusk, ground: "parchment" },
  Night: { sky: styles.night, ground: "night" },
  Moonrise: { sky: styles.moonrise, ground: "teal" }
};

/** An experience as one world of the panorama. */
export const worldOf = (experience: Experience, index: number, { length }: Experience[]): World => ({
  key: experience.slug,
  name: experience.name,
  time: experience.time,
  print: experience.print,
  ...SKIES[experience.time],
  panel: <Panel experience={experience} place={`${two(index + 1)} / ${two(length)}`} />
});

/** Its landscape at the right, and at the left what waits there. */
function Panel({ experience: { href, title, lines, promise, scene }, place }: { experience: Experience; place: string }) {
  return (
    <>
      <div className={styles.picture}><Picture of={scene} fill sizes="(width < 720px) 100vw, 70vw" decorative /></div>
      <div className={styles.words}>
        <p className={`type-action ${styles.over}`}><em>Experiences</em><span className="accent" aria-hidden="true">{place}</span></p>
        <h2 className={`type-hero ${styles.title}`}><Lean>{title}</Lean></h2>
        <p className={`type-lead ${styles.lines}`}>{lines}</p>
        <Action href={href} tone="accent" line>{promise}</Action>
      </div>
    </>
  );
}

const two = (value: number) => String(value).padStart(2, "0");
