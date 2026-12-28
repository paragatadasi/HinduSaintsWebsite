import type { ReactNode } from "react";
import { Action } from "@/components/actions/action";
import { PageTools } from "@/components/actions/page-tools";
import { Icon } from "@/components/icon";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { Lean } from "@/components/type/lean";
import type { Ground, Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./print-opening.module.css";

type Props = {
  slug: string;
  href: string;
  title: string;
  ground: Ground;
  /** Its print, the same that led here. */
  picture?: PictureRecord;
  /** What stands there instead, where nobody has made a print yet: a map with the place on it. */
  instead?: ReactNode;
  /** Where all of its kind are, and in a few words what it belongs to: "Traditions · Shirdi". */
  among: { href: string; words: string };
  over?: string;
  lead?: string;
  /** What to do first. The tools of the page follow. */
  children?: ReactNode;
};

/**
 * The opening of a place or a tradition: its print on a coloured ground, and beside it what it is, in two or three
 * sentences. Many have neither a print nor a position yet. They open with the quiet lotus of a cover without a portrait.
 */
export function PrintOpening({ slug, href, title, ground, picture, instead, among, over, lead, children }: Props) {
  const print = picture ? <Morph of="print" slug={slug}><div className={styles.print}><Picture of={picture} fill sizes="(width < 720px) 64vw, 27rem" first decorative /></div></Morph> : instead;
  return (
    <header className={styles.opening} data-ground={ground}>
      <div className={`page ${styles.inside}`}>
        <div className={print ? styles.picture : styles.blank}>{print || <Icon name="lotus" />}</div>
        <div className={styles.words}>
          <p className={styles.over}><Action href={among.href} tone="accent" line><em>{among.words}</em></Action>{over && <span className="type-small quiet">{over}</span>}</p>
          <h1 className="type-title"><Lean>{title}</Lean></h1>
          {lead && <p className="type-body"><Lean>{lead}</Lean></p>}
          <div className={styles.tools}><PageTools href={href}>{children}</PageTools></div>
        </div>
      </div>
    </header>
  );
}
