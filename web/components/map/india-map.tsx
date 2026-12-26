"use client";

import clsx from "clsx";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Picture } from "@/components/pictures/picture";
import { vars } from "@/lib/design/vars";
import type { Picture as PictureRecord } from "@/lib/library/schema";
import styles from "./india-map.module.css";
import { Land } from "./land";
import type { Side } from "./placing";
import { distance, dotOf, INDIA, type Frame, type Spot } from "./projection";

export type MapPlace = {
  slug: string;
  name: string;
  spot: Spot;
  /** Where its name covers least (placing.ts). */
  side: Side;
  /** How many saints belong to it. The more, the larger its dot. */
  saints: number;
  /** A print is pinned beside its place (placing.ts). A place without one is a dot. */
  print?: { picture: PictureRecord; at: Spot };
  /** Its name stands on the map, and not only while it is chosen: close to the dot, or clear of the sun around it. */
  named?: "close" | "clear";
  /** Stays on the map as a trace while a year is chosen in which nobody from here was alive. */
  resting?: boolean;
};

/** How wide the prints and the sun around a chosen dot are, in units of the map. */
export type Sizes = { print: number; sun: number };

type Props = {
  /** In the order the arrow keys go through them. */
  places: MapPlace[];
  sizes: Sizes;
  chosen?: string;
  /** The shape of a whole state that was chosen instead of a place (drawn.ts). */
  state?: string;
  onChoose: (slug: string) => void;
  /** The part of the country to show. The spots are then measured in this part (projection.ts, within). */
  part?: Frame;
};

/**
 * India with places on it. A touch anywhere chooses the place that lies nearest, so nobody has to hit a dot. The Tab key
 * finds the map once, and the arrow keys go from place to place.
 */
export function IndiaMap({ places, sizes, chosen, state, onChoose, part = INDIA }: Props) {
  const map = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<string>();
  const awake = places.filter(({ resting }) => !resting);
  const first = awake.some(({ slug }) => slug === chosen) ? chosen : awake[0]?.slug;
  const height = (INDIA.width * part.height) / part.width;
  const cut = part.width < INDIA.width || part.height < INDIA.height;
  // A print is a part of the map, and the map is at most as wide as a phone, or 32rem on anything larger.
  const share = sizes.print / INDIA.width;
  const printed = `(width < 720px) ${Math.ceil(90 * share)}vw, ${Math.ceil(32 * share)}rem`;

  const nearest = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const { left, top, width } = map.current!.getBoundingClientRect();
    const unit = INDIA.width / width;
    const here = { x: (clientX - left) * unit, y: (clientY - top) * unit };
    return awake.map((place) => ({ place, far: farFrom(place, here, sizes.print) })).toSorted((one, other) => one.far - other.far)[0];
  };

  // Whoever has chosen a place goes on from there with the arrow keys.
  const choose = (slug: string) => {
    onChoose(slug);
    map.current!.querySelector<HTMLElement>(`[data-place="${slug}"]`)!.focus({ preventScroll: true });
  };
  const onClick = (event: MouseEvent) => {
    // The keyboard and a screen reader press one certain button. A finger means whatever lies nearest.
    const pressed = event.detail === 0 && event.target instanceof Element && event.target.closest<HTMLElement>("[data-place]")?.dataset.place;
    const slug = pressed || nearest(event)?.place.slug;
    if (slug) choose(slug);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const found = nearest(event);
    setNear(found && found.far < sizes.print / 2 ? found.place.slug : undefined);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const here = awake.findIndex(({ slug }) => slug === (event.target as HTMLElement).dataset.place);
    const to = { ArrowRight: here + 1, ArrowDown: here + 1, ArrowLeft: here - 1, ArrowUp: here - 1, Home: 0, End: -1 }[event.key];
    if (to === undefined || here < 0) return;
    event.preventDefault();
    choose(awake.at(to % awake.length)!.slug);
  };

  /* The places are the buttons. The map around them only makes them larger for a finger, and passes the arrow keys on. */
  /* oxlint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/prefer-tag-over-role */
  return (
    <div
      ref={map}
      role="group"
      aria-label="Map of India"
      className={styles.map}
      style={vars({ "--ratio": part.width / part.height, "--print": sizes.print, "--sun-size": sizes.sun })}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setNear(undefined)}
    >
      <div className={clsx(styles.land, cut && styles.cut)}><Land frame={part} state={state} /></div>
      <svg className={styles.lines} viewBox={`0 0 ${INDIA.width} ${height}`} aria-hidden="true">
        {places.map(({ slug, spot, print, resting }) => print && <line key={slug} className={clsx(slug === chosen && styles.chosen, resting && styles.resting)} x1={spot.x} y1={spot.y} x2={print.at.x} y2={print.at.y} />)}
      </svg>
      {places.map(({ slug, name, spot, side, saints, print, named, resting }) => (
        <button
          key={slug}
          type="button"
          data-place={slug}
          className={clsx(styles.place, named && styles[named], slug === chosen && styles.chosen, slug === near && !resting && styles.near, resting && styles.resting)}
          style={vars({ "--x": spot.x, "--y": spot.y, "--dot": dotOf(saints) })}
          tabIndex={slug === first ? 0 : -1}
          aria-pressed={slug === chosen}
          aria-hidden={resting}
          disabled={resting}
        >
          <span className={styles.dot} />
          <span className={styles.sign} style={vars({ "--x": (print?.at.x ?? spot.x) - spot.x, "--y": (print?.at.y ?? spot.y) - spot.y, "--turn": `${turnOf(slug)}deg` })}>
            {print && <span className={styles.print}><Picture of={print.picture} fill sizes={printed} decorative /></span>}
            <span className={styles.name} data-side={side}>{name}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** From a point to a place: to its dot, or to the edge of its print. */
function farFrom({ spot, print }: MapPlace, point: Spot, size: number) {
  const dot = distance(spot, point);
  if (!print) return dot;
  const beside = (from: number, to: number) => Math.max(0, Math.abs(from - to) - size / 2);
  return Math.min(dot, Math.hypot(beside(point.x, print.at.x), beside(point.y, print.at.y)));
}

/** Nobody pins a picture quite straight. The same one always hangs the same way. */
const turnOf = (slug: string) => ([...slug].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % 7) - 3;
