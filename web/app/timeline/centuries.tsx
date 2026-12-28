import { memo } from "react";
import type { CoverSaint } from "@/components/pictures/cover";
import { Face } from "@/components/pictures/face";
import { ordinalOf } from "@/lib/centuries";
import { vars } from "@/lib/design/vars";
import { useJourney } from "@/lib/journey";
import styles from "./centuries.module.css";

export type Person = CoverSaint & {
  slug: string;
  href: string;
  /** Other names they are found by. */
  names: string[];
};

export type Century = {
  /** Absent for the undated. */
  century?: number;
  people: Person[];
};

/** With so many faces in it there is room for the word "century" above them. */
const ROOMY = 5;

/**
 * Everybody in the archive as a small face, once: a few at first, and then a wall of them. Centuries with few people stand
 * beside each other. The Tab key stops here only once, and the arrow keys go on from face to face (mingle.ts). A face is a
 * plain link and not a <PageLink>, because the hand that slides over it decides which page is fetched and opened. All are
 * grey, until somebody is meant or has been met.
 */
export const Centuries = memo(function Centuries({ centuries }: { centuries: Century[] }) {
  const { met } = useJourney();
  return (
    <ol className={styles.centuries}>
      {centuries.map(({ century, people }, place) => (
        <li key={century ?? "undated"} className={styles.century} style={vars({ "--count": people.length })} data-early={(century !== undefined && century < 0) || undefined}>
          <Name century={century} roomy={people.length >= ROOMY} />
          <ul className={styles.faces}>
            {people.map(({ slug, name, href, ground, portrait, dates }, index) => (
              <li key={slug}>
                <a
                  href={href}
                  className={styles.face}
                  style={vars({ "--ink": portrait && `url(#${portrait.toned ? "tone" : "ink"}-${ground})` })}
                  aria-label={dates ? `${name}, ${dates}` : name}
                  tabIndex={place || index ? -1 : 0}
                  draggable={false}
                  data-face
                  data-met={met.includes(slug) || undefined}
                >
                  <Face portrait={portrait} name={name} />
                </a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
});

function Name({ century, roomy }: { century?: number; roomy: boolean }) {
  if (century === undefined) return <h2 className={`type-name ${styles.name}`}><em>Undated</em></h2>;
  const { number, ending } = ordinalOf(century);
  return (
    <h2 className={`type-name ${styles.name}`}>
      {number}<span className={styles.ending}>{ending}</span><em className={roomy ? undefined : "unseen"}> century</em>
      {century < 0 && <span className={`type-caps ${styles.era}`}> BCE</span>}
    </h2>
  );
}
