import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Medallion } from "@/components/pictures/medallion";
import type { Saint } from "@/lib/library/records";
import styles from "./names.module.css";

type Named = {
  href: string;
  name: string;
  /** Under the name: where it lies, or how many belong to it. */
  note?: string;
  saints: Saint[];
};

/** As many faces as fit beside a long name. */
const FACES = 4;

/** Traditions and places without a picture: their names, and the faces of the people who belong to them, if there are any. */
export const Names = ({ of }: { of: Named[] }) => (
  <ul className={styles.names}>
    {of.map(({ href, name, note, saints }) => (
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
    ))}
  </ul>
);
