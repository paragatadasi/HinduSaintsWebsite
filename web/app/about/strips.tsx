import { PageLink } from "@/components/actions/page-link";
import { Picture } from "@/components/pictures/picture";
import { getArt, pickSaints } from "@/lib/library";
import styles from "./strips.module.css";

/** Old photographs, all printed in one warm black and white. Two neighbours are never equally near. */
const TEN = [
  "sri-anandamoyi-ma", "sri-lahiri-mahasaya", "sri-sarada-devi", "sri-vijay-krishna-goswami", "sri-paramahansa-ramakrishna-2",
  "sri-shirdi-sai-baba", "sri-ramani-mohan-chakrabarti-later-bholanath", "sri-swami-vivekananda", "sri-gondavalekar-maharaj", "sri-sitaramdas-omkarnath"
];

/**
 * Ten saints side by side from edge to edge. The one a mouse or the keyboard rests on opens and says who it is. A finger has
 * no such rest, so it finds a row to swipe, with every name in it.
 */
export async function Strips() {
  const saints = (await pickSaints(TEN)).filter(({ href }) => href);
  const pictures = await Promise.all(saints.map(({ slug }) => getArt(`/art/about/${slug}.webp`)));
  return (
    <ul className={styles.strips} data-ground="charcoal" aria-label="Saints of the archive">
      {saints.map(({ slug, href, shortName }, index) => (
        <li key={slug} className={styles.strip}>
          <PageLink href={href!} className={styles.door}>
            <span className={styles.figure}><Picture of={pictures[index]} fill sizes="(width < 720px) 60vw, 33vw" decorative /></span>
            <span className={`type-name ${styles.name}`}><em>{shortName}</em></span>
          </PageLink>
        </li>
      ))}
    </ul>
  );
}
