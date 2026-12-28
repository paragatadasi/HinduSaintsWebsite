import clsx from "clsx";
import type { ReactNode } from "react";
import { PageTools } from "@/components/actions/page-tools";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { TitleLines } from "@/components/pictures/title-lines";
import { Lean } from "@/components/type/lean";
import { fillsPoster } from "@/lib/design/framing";
import { titleOn } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Reading } from "@/lib/library/records";
import styles from "./poster-opening.module.css";

type Props = {
  reading: Pick<Reading, "slug" | "href" | "title" | "ground" | "picture" | "over">;
  /** What stands on the poster where the others promise something: how long it takes. */
  note?: string;
  lead?: string;
  /** What to do first. The tools of the page follow. */
  children?: ReactNode;
};

/**
 * The opening of a story or a collection. On a phone it is the poster itself, as wide as the page, so a poster somebody
 * touches simply grows. On a laptop the title stands beside the picture, on the same ground.
 */
export function PosterOpening({ reading: { slug, href, title, ground, picture, over }, note, lead, children }: Props) {
  const { lines, size, place } = titleOn(picture, title);
  return (
    <header className={clsx(styles.opening, !fillsPoster(picture) ? styles.sinking : !picture.bleeds && styles.free)} data-ground={ground} style={vars({ "--size": size, "--x": place?.x, "--y": place?.y })}>
      <Morph of="reading" slug={slug}>
        <div className={styles.picture}><Picture of={picture} fill sizes="(width < 720px) 100vw, 55vw" first /></div>
        <div className={styles.words}>
          {over && <p className={styles.over}>{over}</p>}
          <h1 className={styles.title}><TitleLines lines={lines} /></h1>
          {note && <p className={styles.note}>{note}</p>}
        </div>
      </Morph>
      {lead && <p className={`type-lead ${styles.lead}`}><Lean>{lead}</Lean></p>}
      <div className={styles.tools}><PageTools href={href}>{children}</PageTools></div>
    </header>
  );
}
