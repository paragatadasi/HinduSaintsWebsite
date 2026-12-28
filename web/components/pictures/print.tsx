import clsx from "clsx";
import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Lean } from "@/components/type/lean";
import { arrangeTitle, plain, widestWord } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Ground, Picture as PictureRecord } from "@/lib/library/schema";
import { slugOf } from "@/lib/params";
import { Answer } from "./answer";
import answer from "./answer.module.css";
import { Morph } from "./morph";
import { Picture } from "./picture";
import styles from "./print.module.css";

type Props = {
  title: string;
  ground: Ground;
  picture?: PictureRecord;
  /** The leaning line above the name of a place: its region. Traditions have none. */
  over?: string;
  /** What a touch does: "Visit", "Explore", "On the map". */
  action: string;
  chosen?: boolean;
  sizes?: string;
  /** In sight as soon as the page opens (<Picture>). */
  first?: boolean;
} & ({ href: string; onChoose?: undefined } | { href?: undefined; onChoose: () => void });

/** How wide a line of the title may be, as a part of the print. */
const ROOM = 0.79;

/** A place or a tradition: a square print above a field of colour. The same for both, so the next step looks familiar. */
export function Print({ title, ground, picture, over, action, chosen, href, onChoose, sizes = "(width < 720px) 44vw, 21rem", first }: Props) {
  const print = picture && <span className={styles.picture}><Picture of={picture} fill sizes={sizes} first={first} decorative /></span>;
  const content = (
    <>
      {print && href ? <Morph of="print" slug={slugOf(href)!}>{print}</Morph> : print ?? <span className={styles.blank}><Icon name="lotus" /></span>}
      <span className={styles.field}>
        {over && <em className={styles.over}>{over}</em>}
        <strong className={styles.title} style={vars({ "--size": Math.min(0.104, arrangeTitle(plain(title), ROOM).size), "--widest": widestWord(title) })}><Lean>{title}</Lean></strong>
        <span className={styles.action}>{action}</span>
      </span>
      <Answer />
    </>
  );
  const props = { className: clsx(answer.forward, styles.print, chosen && styles.chosen), "data-ground": ground };
  return href === undefined
    ? <button type="button" {...props} aria-pressed={chosen} onClick={onChoose}>{content}</button>
    : <PageLink href={href} {...props}>{content}</PageLink>;
}
