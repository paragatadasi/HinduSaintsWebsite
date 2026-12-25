"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Band } from "@/components/frame/band";
import { Rail } from "@/components/movement/rail";
import { useNamedDeck } from "@/components/movement/use-deck";
import { vars } from "@/lib/design/vars";
import styles from "./pond.module.css";

type Props = {
  painting: string;
  saints: Array<{ slug: string; name: string; face: ReactNode; beside: ReactNode }>;
  /** The meditation. */
  children: ReactNode;
};

/** The water with one face on it, and everybody else at its edge. Whoever is called comes closer. */
export function Pond({ painting, saints, children }: Props) {
  const { index, turnTo } = useNamedDeck(saints.map(({ slug }) => slug));
  const water = useRef<HTMLDivElement>(null);
  const chosen = saints[index];

  // The one who came closer keeps a place at the edge, and the shelf shows it.
  const edge = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const place = edge.current?.parentElement;
    place?.parentElement?.scrollTo({ left: place.offsetLeft - (place.parentElement.clientWidth - place.clientWidth) / 2 });
  }, [index]);

  const call = (place: number) => {
    turnTo(place);
    water.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <>
      <div className={styles.pond} data-ground="celadon" style={vars({ "--painting": `url(${painting})` })}>
        <div className={`page ${styles.water}`}>
          <div className={styles.words}>{children}</div>
          <div ref={water} className={styles.companion} aria-live="polite">{chosen && <div key={chosen.slug}>{chosen.beside}</div>}</div>
        </div>
      </div>
      <Band ground="forest">
        <Rail title="At the water’s *edge*">
          {saints.map(({ slug, name, face }, place) => (
            <button key={slug} ref={place === index ? edge : undefined} type="button" className={`type-small ${styles.face}`} aria-pressed={place === index} style={vars({ "--place": place })} onClick={() => call(place)}>
              {face}
              <span>{name}</span>
            </button>
          ))}
        </Rail>
      </Band>
    </>
  );
}
