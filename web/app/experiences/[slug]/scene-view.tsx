import { memo, useLayoutEffect, useRef, useState } from "react";
import { Land } from "@/components/landscape/land";
import { Orb } from "@/components/landscape/marks";
import { Picture } from "@/components/pictures/picture";
import type { Layer } from "@/lib/design/landscape";
import type { Scene } from "@/lib/design/pilgrimages";
import { savesData, spared } from "@/lib/design/saves-data";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./walk.module.css";

type Props = {
  index: number;
  scene: Scene;
  /** Whether it is the first or the last scene, which show the same land. */
  gate: boolean;
  /** For which window. The browser only knows it once the page is there. */
  shape?: "wide" | "tall" | "both";
  pictures: Record<string, PictureRecord>;
};

/** How wide a layer is shown. The first and the last scene ask for the very files the panorama on Home has shown before. */
const sizesOf = ({ strip, stand, w = 100 }: Layer, gate: boolean) => {
  if (strip) return "(max-aspect-ratio: 9/10) 220vw, 120vw";
  if (stand) return "118vw";
  return gate ? `(max-aspect-ratio: 9/10) ${Math.round(w * 1.06)}vw, ${Math.round(w * 0.5)}vw` : `(max-aspect-ratio: 9/10) ${Math.round(w)}vw, ${Math.round((w / 165) * 100)}vw`;
};

/** What stands at one place: its sun, whoever is in it, and its cut layers of land. ./scenery.ts says where. While somebody walks, React has nothing to do with it. */
export const SceneView = memo(function SceneView({ index, scene: { layers, orb, figure }, gate, shape, pictures }: Props) {
  const element = useRef<HTMLDivElement>(null);
  // The first scene comes from the server. All others are painted here, and know how slow the network is.
  const [saves] = useState(() => index > 0 && savesData()), asks = (sizes: string) => (saves ? spared(sizes) : sizes);

  // A scene is only there because somebody will soon see it, so its pictures are fetched at once. They appear together, and nobody waits long for the last one.
  useLayoutEffect(() => {
    const scene = element.current!;
    const show = () => {
      scene.dataset.ready ??= "";
    };
    const late = setTimeout(show, 1500);
    void Promise.all([...scene.querySelectorAll<HTMLElement>("[data-land], [data-figure]")].map(async (piece) => {
      const image = piece.querySelector("img");
      if (image) image.loading = "eager";
      // A window that changes its size may ask for another file in between. Then that one counts.
      await image?.decode().catch(() => image.complete || new Promise((loaded) => image.addEventListener("load", loaded, { once: true })));
      piece.dataset.here = "";
    })).then(show);
    return () => clearTimeout(late);
  }, [shape]);

  return (
    <div ref={element} className={styles.scene} data-scene={index}>
      <Orb ink={orb}>
        {figure && (
          <span className={styles.figure} style={vars({ "--x": figure.middle[0], "--y": figure.middle[1], "--wide": figure.wide })} data-figure>
            <Picture of={pictures[figure.src]} sizes={asks("(max-aspect-ratio: 9/10) 48vw, 30vw")} decorative />
          </span>
        )}
      </Orb>
      {layers.filter(({ only }) => !only || shape === "both" || only === shape).map((layer) => <Land key={layer.src} layer={layer} picture={pictures[layer.src]} sizes={asks(sizesOf(layer, gate))} />)}
    </div>
  );
});
