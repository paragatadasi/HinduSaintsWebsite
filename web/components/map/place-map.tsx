import { PageLink } from "@/components/actions/page-link";
import { Land } from "./land";
import styles from "./place-map.module.css";
import { INDIA, type Spot } from "./projection";

type Props = {
  slug: string;
  /** Where it lies. A whole state is tinted instead. */
  spot?: Spot;
  shape?: string;
  /** All other places on the map, as small lights. */
  others: Spot[];
};

/** India with one place on it, as the picture of the place's opening. A touch leads to the map, with the place chosen. */
export function PlaceMap({ slug, spot, shape, others }: Props) {
  return (
    <PageLink href={`/map#${slug}`} className={styles.map} data-low>
      <Land state={shape} />
      <svg viewBox={`0 0 ${INDIA.width} ${INDIA.height}`} aria-hidden="true">
        {others.map(({ x, y }, index) => <circle key={index} cx={x} cy={y} r="5" className={styles.other} />)}
        {spot && <circle cx={spot.x} cy={spot.y} r="52" vectorEffect="non-scaling-stroke" className={styles.sun} />}
        {spot && <circle cx={spot.x} cy={spot.y} r="14" className={styles.spot} />}
      </svg>
      <span className={`type-small ${styles.words}`}>On the map</span>
    </PageLink>
  );
}
