import { Action } from "@/components/actions/action";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import { getArt } from "@/lib/library";
import styles from "./opening.module.css";

/**
 * Guruji before the red sun, and his two words. The sun rises, he steps before it, and the words follow. This photograph is
 * the organisation's own and the only one of him on this site. Nobody generates or alters one.
 */
export async function Opening() {
  const [guruji, sun, rays] = await Promise.all([getArt("/art/about/guruji.webp"), getArt("/art/about/sun.svg"), getArt("/art/about/rays.svg")]);
  return (
    <header className={styles.opening} data-ground="dawn">
      <div className={styles.sun}>
        <span className={styles.rays}><Picture of={rays} fill sizes="100vw" first decorative /></span>
        <span className={styles.disc}><Picture of={sun} fill sizes="100vw" first decorative /></span>
      </div>
      <div className={styles.guruji}><Picture of={guruji} sizes="(width < 720px) 100vw, 58vw" first /></div>
      <div className={styles.words}>
        <p className="type-caps accent">Paramahamsa Vishwananda</p>
        <h1 className={`type-display ${styles.love}`}><Lean>Just *Love.*</Lean></h1>
        <p className={`type-lead ${styles.message}`}>The simple message of our beloved Guruji guides everything we do. This archive of saints is offered in devotion to him.</p>
        <Action href="#purpose" arrow="down" tone="accent" line>Discover our purpose</Action>
      </div>
    </header>
  );
}
