import { Picture } from "@/components/pictures/picture";
import { archView, GUESTS, orbIn, poseIn, sceneAt } from "@/lib/design/landscape";
import { vars } from "@/lib/design/vars";
import { getArt } from "@/lib/library";
import { Breeze } from "./breeze";
import styles from "./doorway.module.css";
import { Land } from "./land";
import { Cuts, Orb } from "./marks";

/** An arch, in hundredths of its height. */
const ARCH = archView(85, 100);
const across = (part: number) => `${((100 * part) / ARCH.width).toFixed(2)}%`;
const up = (part: number) => `${((100 * part) / ARCH.height).toFixed(2)}%`;
/** How wide something is shown, on a phone and on a laptop, if the arch is so wide there. */
const sizesOf = (wide: number) => `(width < 720px) ${Math.round((36 * wide) / ARCH.width)}vw, ${Math.round((20 * wide) / ARCH.width)}vw`;

/**
 * The first picture of a pilgrimage as somebody sees it through an arch, with Ganesha or Krishna in the sun. Everything has its
 * place as a part of the arch, so nothing is measured and nothing jumps. It fills whatever it stands in and leans with --aside.
 */
export async function Doorway({ to }: { to: keyof typeof GUESTS }) {
  const { layers, sky: [above, below], orb } = sceneAt(to), { src, middle: [x, y], wide, sun } = GUESTS[to];
  const disc = orbIn([...sun], ARCH), lands = layers.flatMap((layer) => {
    const pose = poseIn(layer, ARCH);
    return pose ? [{ layer, pose }] : [];
  });
  const [figure, ...pictures] = await Promise.all([src, ...lands.map(({ layer }) => layer.src)].map(getArt));
  return (
    <Breeze
      className={styles.doorway}
      style={vars({ "--above": above, "--below": below, "--sun-left": across(disc.x - disc.size / 2), "--sun-foot": up(disc.y - disc.size / 2), "--sun-wide": across(disc.size) })}
      data-doorway={to}
    >
      <Cuts />
      <Orb ink={orb}>
        <span className={styles.guest} style={vars({ "--x": x, "--y": y, "--wide": wide })}><Picture of={figure} sizes={sizesOf(disc.size * wide)} decorative /></span>
      </Orb>
      {lands.map(({ layer, pose: { left, bottom, width, height } }, index) => (
        <Land
          key={layer.src}
          layer={layer}
          picture={pictures[index]}
          sizes={sizesOf(width)}
          place={{ "--left": across(left), "--foot": up(bottom), "--wide": across(width), "--high": height && up(height), "--near": (layer.depth - 0.55).toFixed(2) }}
        />
      ))}
    </Breeze>
  );
}
