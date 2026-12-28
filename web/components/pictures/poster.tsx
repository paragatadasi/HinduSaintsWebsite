import clsx from "clsx";
import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { fillsPoster } from "@/lib/design/framing";
import { titleOn } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { Reading } from "@/lib/library/records";
import { toWatch } from "@/lib/params";
import { Answer } from "./answer";
import answer from "./answer.module.css";
import { Picture } from "./picture";
import styles from "./poster.module.css";
import sheet from "./sheet.module.css";
import { TitleLines } from "./title-lines";

type Props = {
  reading: Pick<Reading, "title" | "href" | "ground" | "picture" | "over" | "promise" | "kind">;
  /** How wide the poster is shown, as in the `sizes` of an <img>. */
  sizes?: string;
  /** In sight as soon as the page opens (<Picture>). */
  first?: boolean;
  /** Small, in a link that says more. That one opens the reading and promises what a touch does, so the poster does neither. */
  inLink?: boolean;
};

/** What a touch on a reading does, with its sign: "Read the story" and an arrow, or "Watch · 2:37" after a small triangle. */
export const Promised = ({ of: { kind, promise } }: { of: Pick<Reading, "kind" | "promise"> }) => <>{kind === "Film" && <Icon name="play" />}{promise}{kind !== "Film" && <Icon name="arrow-right" />}</>;

/** The poster of a story, a film, an essay or a collection. Its last line promises exactly what a touch does. */
export function Poster({ reading: { title, href, ground, picture, over, promise, kind }, sizes = "(width < 720px) 65vw, 22rem", first, inLink }: Props) {
  const { lines, size, place } = titleOn(picture, title);
  const content = (
    <>
      <span className={`${sheet.picture} ${styles.picture}`}><Picture of={picture} fill sizes={sizes} first={first} decorative /></span>
      {over && <span className={styles.over}>{over}</span>}
      <strong className={styles.title} style={vars({ "--size": size, "--lines": lines.length, "--x": place?.x, "--y": place?.y })}><TitleLines lines={lines} /></strong>
      {!inLink && <span className={`${sheet.promise} ${styles.promise}`}><Promised of={{ kind, promise }} /></span>}
      <Answer />
    </>
  );
  const props = { className: clsx(sheet.sheet, answer.forward, styles.poster, !fillsPoster(picture) && styles.sinking, inLink && styles.inLink), "data-ground": ground };
  return inLink ? <span {...props}>{content}</span> : <PageLink href={kind === "Film" ? toWatch(href) : href} {...props}>{content}</PageLink>;
}
