import clsx from "clsx";
import type { ReactNode } from "react";
import { Mark } from "@/components/frame/mark";
import { partsOf } from "@/lib/design/titles";
import { vars } from "@/lib/design/vars";
import type { PageGround, PosterGround } from "@/lib/library/schema";
import type { Banner } from "@/lib/share";
import type { z } from "zod";
import styles from "./card.module.css";

type Props = {
  /** The name of its file in public/art/cards. */
  name: Banner;
  /** The headline, line by line: ["Step into", "the world of", "*the saints*"]. */
  title: string[];
  ground: PageGround | z.infer<typeof PosterGround>;
  /** Where the headline stands: below our name, at the foot, or on the right with our name. */
  stands?: "high" | "low" | "beside";
  /** The size of its type, as a part of the width. */
  size?: number;
  /** How far the words stand from the left, where the picture needs the edge. */
  inset?: number;
  /** What it shows. Everything in it has its place as a part of the card. */
  children: ReactNode;
};

/**
 * What a chat shows for a link to one of the pages that lead on: its picture with a headline and our name, 1200 × 630. Every length is
 * a part of its width, so it is the same picture at every size.
 */
export function Card({ name, title, ground, stands = "high", size = 9, inset = 5.4, children }: Props) {
  return (
    <figure className={clsx(styles.card, styles[stands])} style={vars({ "--size": size, "--inset": inset })} data-ground={ground} data-card={name}>
      {children}
      <p className={styles.name}><Mark className={styles.mark} />Hindu <em>saints</em></p>
      <h2 className={styles.title}>
        {title.map((line) => <span key={line}>{partsOf(line).map(({ text, leans }) => (leans ? <em key={text}>{text}</em> : text))}</span>)}
      </h2>
    </figure>
  );
}
