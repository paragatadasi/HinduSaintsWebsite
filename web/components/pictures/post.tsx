import { Action } from "@/components/actions/action";
import { firstLines } from "@/lib/captions";
import type { Post as PostRecord } from "@/lib/library/records";
import { Picture } from "./picture";
import styles from "./post.module.css";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A post of the archive: its first picture, the day, the first lines, and the way to all of it on Instagram. */
export function Post({ post: { href, postedAt, caption, slides } }: { post: PostRecord }) {
  return (
    <article className={styles.post}>
      <span className={styles.picture}><Picture of={{ src: slides[0], width: 4, height: 5, alt: "", kind: "slide" }} fill sizes="(width < 720px) 90vw, 22rem" decorative /></span>
      <div className={styles.words}>
        <p className="type-small quiet"><time dateTime={postedAt}>{DAY.format(new Date(postedAt))}</time>{slides.length > 1 && ` · ${slides.length} pictures`}</p>
        <div className={`type-lead ${styles.lines}`}>{firstLines(caption).map((line) => <p key={line}>{line}</p>)}</div>
        <Action href={href} tone="accent">The whole post on Instagram</Action>
      </div>
    </article>
  );
}
