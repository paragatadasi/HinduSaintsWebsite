import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Medallion } from "@/components/pictures/medallion";
import type { Place, Tradition } from "@/lib/library/records";
import styles from "./names.module.css";

/** As many faces as fit beside a long name. */
const FACES = 4;

/** Traditions and places without a picture: their names, and the faces of the people who belong to them, if there are any. */
export const Names = ({ of }: { of: Array<Place | Tradition> }) => (
  <ul className={styles.names}>
    {of.map((record) => {
      const { href, name, saints } = record;
      const note = noteOf(record);
      return (
        <li key={href}>
          <PageLink href={href} className={styles.name}>
            <span className={styles.words}>
              <strong className="type-heading">{name}</strong>
              {note && <span className="type-small quiet">{note}</span>}
            </span>
            {saints.length > 0
              ? <span className={styles.faces}>{saints.slice(0, FACES).map((saint) => <Medallion key={saint.slug} portrait={saint.portrait} name={saint.name} ground={saint.ground} printed />)}</span>
              : <Icon name="arrow-right" />}
          </PageLink>
        </li>
      );
    })}
  </ul>
);

/** Where it lies, or else who belongs to it, or how many. */
function noteOf(record: Place | Tradition) {
  const { saints } = record;
  if ("scope" in record && record.region) return record.region;
  return saints.length > 1 ? `${saints.length} saints` : saints[0]?.name;
}
