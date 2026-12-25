import { PageLink } from "@/components/actions/page-link";
import { Lean } from "@/components/type/lean";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import { slugOf } from "@/lib/params";
import { Morph } from "./morph";
import { Picture } from "./picture";
import styles from "./essay-print.module.css";

type Props = {
  title: string;
  href: string;
  /** "7 min read" */
  over: string;
  /** Enough of the first lines to decide whether to read on. */
  opening: string;
  picture: PictureRecord;
  /** In sight as soon as the page opens (<Picture>). */
  first?: boolean;
};

/** An essay of the Journal, as a print with its first lines. */
export function EssayPrint({ title, href, over, opening, picture, first }: Props) {
  return (
    <PageLink href={href} className={styles.essay}>
      <Morph of="reading" slug={slugOf(href)!}>
        <span className={styles.picture}><Picture of={picture} fill sizes="(width < 720px) 90vw, 26rem" first={first} decorative /></span>
      </Morph>
      <span className="type-caps quiet">{over}</span>
      <strong className="type-heading"><Lean>{title}</Lean></strong>
      <span className="type-body quiet">{opening}</span>
    </PageLink>
  );
}
