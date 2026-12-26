import clsx from "clsx";
import { PageLink } from "@/components/actions/page-link";
import { Lean } from "@/components/type/lean";
import type { Essay } from "@/lib/library/records";
import { Morph } from "./morph";
import { Picture } from "./picture";
import styles from "./essay-print.module.css";

type Props = {
  essay: Pick<Essay, "slug" | "title" | "href" | "opening" | "picture" | "text">;
  /** What it belongs to, where that is not clear from the page: the collection, in the Journal. */
  over?: string;
  /** An essay that stands alone is as wide as the page, with its words beside the picture. */
  wide?: boolean;
  /** In sight as soon as the page opens (<Picture>). */
  first?: boolean;
};

/** An essay of the Journal, as a print with its first lines. */
export function EssayPrint({ essay: { slug, title, href, opening, picture, text }, over, wide, first }: Props) {
  return (
    <PageLink href={href} className={clsx(styles.essay, wide && styles.wide)}>
      <Morph of="reading" slug={slug}>
        <span className={styles.picture}><Picture of={picture} fill sizes={`(width < 720px) 90vw, ${wide ? "46rem" : "26rem"}`} first={first} decorative /></span>
      </Morph>
      <span className={styles.words}>
        <span className="type-caps quiet">{over && <>{over} · </>}{text.minutes} min read</span>
        <strong className={wide ? "type-title" : "type-heading"}><Lean>{title}</Lean></strong>
        <span className={`${wide ? "type-lead" : "type-body"} quiet`}>{opening}</span>
      </span>
    </PageLink>
  );
}
