import clsx from "clsx";
import type { ReactNode } from "react";
import { FeedbackTool } from "@/components/feedback/ways";
import { takesFeedback } from "@/lib/feedback/takes";
import { getLines, getPost } from "@/lib/library";
import styles from "./page-tools.module.css";
import { Share } from "./share";
import { Tool } from "./tool";

type Props = {
  /** The address of the page. It says what a note is about, and which post of ours the page grew out of. */
  href: string;
  /** The drawings alone, each with its name when somebody points at it: beside ways in of the page itself, or where there is little room. */
  bare?: boolean;
  /** What is there only on this page, such as "Read his life". It comes first, and a thin line keeps the two apart. */
  children?: ReactNode;
};

/**
 * What somebody can do with every page of a saint, a text, a place, a tradition or a pilgrimage: send it on, write to us about it, and
 * see it on Instagram, if a post of ours is behind it (lib/library/posts.ts). It stands once on each of them, below the first
 * words. <Hero>, <PosterOpening> and <PrintOpening> bring it along.
 */
export async function PageTools({ href, bare, children }: Props) {
  const [[about], post] = await Promise.all([getLines([{ href }]), getPost(href)]);
  return (
    <div className={clsx(styles.row, bare && styles.bare)}>
      {children && <div className={styles.own}>{children}</div>}
      <fieldset aria-label="This page" className={styles.tools}>
        <Share title={about.title} bare={bare} />
        {takesFeedback && <FeedbackTool about={about} bare={bare} />}
        {post && <Tool icon="instagram" name="See the Instagram post" word="Instagram" bare={bare} href={post} />}
      </fieldset>
    </div>
  );
}
