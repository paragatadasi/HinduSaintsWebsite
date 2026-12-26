import { Rail } from "@/components/movement/rail";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./gallery.module.css";
import { Credit } from "./credit";
import { Picture } from "./picture";

type Props = {
  title: string;
  /** Whom the pictures belong to. A caption that only repeats this name is left out. */
  name: string;
  pictures: PictureRecord[];
};

/** All pictures the archive has of somebody, whole and in their own proportions. */
export function Gallery({ title, name, pictures }: Props) {
  return (
    <Rail title={title}>
      {pictures.map((picture) => {
        const caption = picture.alt.replace(/\s*portrait$/i, "") === name ? undefined : picture.alt;
        const ratio = picture.width / picture.height;
        return (
          <figure key={picture.src} className={styles.picture} style={vars({ "--ratio": ratio })}>
            <Picture of={picture} sizes={`(width < 720px) 78vw, ${Math.ceil(24 * ratio)}rem`} decorative={Boolean(caption)} />
            {(caption || picture.credit) && (
              <figcaption className="type-small quiet">
                {caption}{picture.credit && <span className={styles.credit}><Credit of={picture} /></span>}
              </figcaption>
            )}
          </figure>
        );
      })}
    </Rail>
  );
}
