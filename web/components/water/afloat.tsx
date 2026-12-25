import { Icon } from "@/components/icon";
import { Crop } from "@/components/pictures/crop";
import { FRAMINGS, framePicture } from "@/lib/design/framing";
import { vars } from "@/lib/design/vars";
import type { Saint } from "@/lib/library/records";
import styles from "./afloat.module.css";

/** How many times larger than its file a small old portrait may be shown before it stops being a face. */
const LARGEST = 2.6;

type Props = {
  saint: Pick<Saint, "portrait" | "ground">;
  /** The diameter, where the portrait is good enough for it. */
  size: string;
  first?: boolean;
};

/** Somebody on the water: a large round portrait in a ring of light. A lotus stands for whoever has none. */
export function Afloat({ saint: { portrait, ground }, size, first }: Props) {
  const own = portrait && framePicture(portrait, FRAMINGS.beside).w * portrait.width * LARGEST;
  return (
    <span className={styles.afloat} style={vars({ "--size": own ? `min(${size}, ${Math.round(own)}px)` : size })}>
      <span className={styles.face} data-ground={ground}>
        {portrait ? <Crop of={portrait} framing="beside" sizes="18rem" print={portrait} first={first} round /> : <Icon name="lotus" />}
      </span>
    </span>
  );
}
