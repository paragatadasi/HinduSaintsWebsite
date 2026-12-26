import clsx from "clsx";
import type { ReactNode } from "react";
import { Picture } from "@/components/pictures/picture";
import type { PageGround, Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./scene.module.css";

type Props = {
  picture: PictureRecord;
  /** The ground whose words can be read on the calm part of the picture. */
  ground: PageGround;
  /** Where that part is on a laptop. On a phone the words always stand above the picture. */
  words?: "left" | "middle";
  first?: boolean;
  children: ReactNode;
};

/** Words in a drawn landscape, from edge to edge. The picture is made for it, with a calm part for the words. */
export function Scene({ picture, ground, words = "left", first, children }: Props) {
  return (
    <div className={clsx(styles.scene, styles[words])} data-ground={ground}>
      <div className={styles.picture}><Picture of={picture} fill sizes="(width < 720px) 140vw, 100vw" first={first} decorative /></div>
      <div className={styles.words}>{children}</div>
    </div>
  );
}
