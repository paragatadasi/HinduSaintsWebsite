import clsx from "clsx";
import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { fillsCover, liftOf } from "@/lib/design/framing";
import { arrangeName } from "@/lib/design/names";
import { vars } from "@/lib/design/vars";
import type { Ground, Portrait } from "@/lib/library/schema";
import { Answer } from "./answer";
import answer from "./answer.module.css";
import { Crop } from "./crop";
import styles from "./sheet.module.css";

export type CoverSaint = {
  name: string;
  /** Absent for somebody who has no page of their own. */
  href?: string;
  ground: Ground;
  portrait?: Portrait;
  dates?: string;
};

type Props = {
  saint: CoverSaint;
  /** How wide the cover is shown, as in the `sizes` of an <img>. */
  sizes?: string;
  /** In sight as soon as the page opens (<Picture>), or very soon after (<Crop>). */
  first?: boolean;
  soon?: boolean;
  /** Its small <Face> on the same page stands in for the portrait until that has come (<Crop>). */
  glimpse?: boolean | "only";
  /** One of a deck. The one in front shows an arrow, because only that one opens. */
  inDeck?: boolean;
};

/**
 * A saint's cover. Nobody lays one out by hand: the ground comes from the portrait, the portrait is framed around the
 * face, and the name breaks and leans by one rule. A saint added tomorrow has a cover, too.
 */
export function Cover({ saint: { name, href, ground, portrait, dates }, sizes = "(width < 720px) 44vw, 13.5rem", first, soon, glimpse, inDeck }: Props) {
  const { lines, size } = arrangeName(name);
  const content = (
    <>
      {portrait && fillsCover(portrait)
        ? <span className={styles.picture} style={vars({ "--lift": liftOf(portrait) })}><Crop of={portrait} framing="cover" sizes={sizes} print={{ ground, toned: portrait.toned }} first={first} soon={soon} glimpse={glimpse} decorative /></span>
        : <span className={styles.blank}><Icon name="lotus" /></span>}
      <span className={styles.words}>
        <strong className={styles.title} style={vars({ "--size": size })}>
          {lines.map((line, index) => (
            <span key={index} className={styles.line}>{index > 0 && index === lines.length - 1 ? <em>{line}</em> : line}{" "}</span>
          ))}
        </strong>
        <span className={styles.foot}>
          <span>{dates}</span>
          {inDeck && href && <span className={`${styles.arrow} ${styles.ahead}`}><Icon name="arrow-right" /></span>}
        </span>
      </span>
    </>
  );
  return href
    ? <PageLink href={href} className={clsx(styles.sheet, !inDeck && answer.forward)} data-ground={ground}>{content}{!inDeck && <Answer />}</PageLink>
    : <div className={styles.sheet} data-ground={ground}>{content}</div>;
}
