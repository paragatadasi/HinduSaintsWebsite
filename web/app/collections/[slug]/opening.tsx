import { Save } from "@/components/actions/save";
import { Hero } from "@/components/frame/hero";
import { Crop } from "@/components/pictures/crop";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { FRAMINGS } from "@/lib/design/framing";
import type { Collection } from "@/lib/library";
import styles from "./opening.module.css";

/**
 * A picture with enough pixels fills the opening and sinks into its ground. Without one, the small picture of the
 * poster lies on the ground as a print, at the size it really has. So no picture is ever shown larger than it is sharp.
 */
export function Opening({ collection: { slug, href, title, kind, opening, ground, picture, banner } }: { collection: Collection }) {
  const name = `reading-${slug}`;
  const large = banner.width >= FRAMINGS.opening.sharp;
  const hero = (
    <Hero
      title={title}
      ground={ground}
      over={kind}
      lead={opening}
      picture={large && (
        <Morph name={name}>
          {banner.face ? <Crop of={banner} framing="opening" sizes="(width < 720px) 100vw, 50vw" first /> : <Picture of={banner} fill sizes="(width < 720px) 100vw, 50vw" first />}
        </Morph>
      )}
    >
      <Save item={{ href, title, kind }} />
    </Hero>
  );
  if (large) return hero;
  return (
    <div className={styles.opening} data-ground={ground}>
      {hero}
      <Morph name={name}><div className={styles.print}><Picture of={picture} sizes="16rem" first /></div></Morph>
    </div>
  );
}
