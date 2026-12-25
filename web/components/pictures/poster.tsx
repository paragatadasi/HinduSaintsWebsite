import clsx from "clsx";
import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { arrangeTitle } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Reading } from "@/lib/library/records";
import { toWatch } from "@/lib/params";
import { Picture } from "./picture";
import styles from "./poster.module.css";
import sheet from "./sheet.module.css";

type Props = {
  reading: Pick<Reading, "title" | "href" | "ground" | "picture" | "over" | "promise" | "kind">;
  /** How wide the poster is shown, as in the `sizes` of an <img>. */
  sizes?: string;
};

/** The poster of a story, a film, an essay or a collection. Its last line promises exactly what a touch does. */
export function Poster({ reading: { title, href, ground, picture, over, promise, kind }, sizes = "(width < 720px) 65vw, 22rem" }: Props) {
  const { lines, size } = arrangeTitle(title);
  return (
    <PageLink href={kind === "Film" ? toWatch(href) : href} className={clsx(sheet.sheet, styles.poster, over && styles.headed)} data-ground={ground} style={vars({ "--lines": lines.length })}>
      <span className={`${sheet.picture} ${styles.picture}`}><Picture of={picture} fill sizes={sizes} decorative /></span>
      {over && <span className={sheet.over}>{over}</span>}
      <span className={sheet.words}>
        <strong className={sheet.title} style={vars({ "--size": size })}>
          {lines.map((line, index) => (
            <span key={index} className={sheet.line}>
              {line.map(({ text, leans }, part) => (leans ? <em key={part}>{text}</em> : <span key={part}>{text} </span>))}{" "}
            </span>
          ))}
        </strong>
        <span className={sheet.foot}>
          <span className={styles.promise}>{kind === "Film" && <Icon name="play" />}{promise}</span>
        </span>
      </span>
    </PageLink>
  );
}
