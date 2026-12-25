import { vars } from "@/lib/design/vars";
import type { PaperMapView } from "./arrange";
import { IndiaMap } from "./india-map";
import styles from "./paper-map.module.css";
import { SmallIndia } from "./small-india";

type Props = {
  view: PaperMapView;
  chosen?: string;
  /** The shape of a whole state that was chosen instead of a place. */
  state?: string;
  onChoose: (slug: string) => void;
};

/**
 * The places of one life, pinned to the part of India they lie in. A small India in the corner says which part that is.
 * It stands alone on its page, so the team can still put another way to follow a life in its place.
 */
export function PaperMap({ view: { part, places, sizes, corner }, chosen, state, onChoose }: Props) {
  return (
    <div className={styles.paper} style={vars({ "--ratio": part.width / part.height })}>
      <IndiaMap places={places} sizes={sizes} part={part} chosen={chosen} state={state} onChoose={onChoose} />
      {corner && <div className={styles.corner} style={vars({ "--x": corner.x, "--y": corner.y, "--wide": corner.width })}><SmallIndia part={part} /></div>}
    </div>
  );
}
