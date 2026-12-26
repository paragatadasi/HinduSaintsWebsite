"use client";

import clsx from "clsx";
import { memo, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Face } from "@/components/pictures/face";
import { Picture } from "@/components/pictures/picture";
import { vars } from "@/lib/design/vars";
import type { Ground, Picture as PictureRecord, Portrait } from "@/lib/library/schema";
import { Land } from "./land";
import { INDIA, type Spot } from "./projection";
import { LARGER, nearestTo, REACH, SLIP, standOf, type Finger } from "./reach";
import styles from "./saints-map.module.css";

export type SaintsPlace = {
  slug: string;
  name: string;
  spot: Spot;
  /** Where its portraits stand. Without it there is only a dot, and they come when the place does. */
  at?: Spot;
  /** Up to three of its saints. */
  faces: Array<{ slug: string; name: string; ground: Ground; portrait?: Portrait }>;
  /** Shown instead of them where nobody is known. */
  print?: PictureRecord;
  /** Stands behind its name as long as it is in front: "2 saints". */
  note?: string;
  /** Not there while a year is chosen in which nobody from here was living. */
  resting?: boolean;
};

type Props = {
  /** In the order the arrow keys go through them. */
  places: SaintsPlace[];
  chosen?: string;
  /** The shape of a whole state that was chosen instead of a place (drawn.ts). */
  state?: string;
  onChoose: (slug: string) => void;
};

/** A finger that rests as long as this, or moves sideways, slides over the map. Any other movement scrolls the page. In milliseconds and pixels. */
const REST = 160;
const ASIDE = 7;
/** After it is lifted, the place stays in front for a moment. */
const STAY = 900;
/** Letters on the map are about so large in its units. The browser measures the name as soon as it is there. */
const LETTER = 40;

/**
 * India with the portraits of the saints beside their places. The map answers wherever it is touched: the nearest place
 * comes forward with its name and its saints, and a sun moves to it. With a mouse or the keyboard this is only a look, and
 * a click or Enter chooses. A finger that slides over the map chooses as it goes, and a swipe up or down scrolls the page.
 */
export function SaintsMap({ places, chosen, state, onChoose }: Props) {
  const map = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const [near, setNear] = useState<string>();
  /** Whoever has found out how it works needs no hint any more. */
  const [slid, setSlid] = useState(false);

  const awake = places.filter(({ resting }) => !resting).map((place) => ({ ...place, at: atOf(place) }));
  const looked = awake.find(({ slug }) => slug === near);
  const front = looked ?? awake.find(({ slug }) => slug === chosen);
  const first = front?.slug ?? awake[0]?.slug;
  const words = front && (looked && front.note ? `${front.name} ${front.note}` : front.name);

  /* ---- the name, on whatever side has room for it */
  const finger = useRef<Finger>(undefined);
  const others = awake.filter((place) => place !== front && places.some(({ slug, at }) => slug === place.slug && at)).map(({ at }) => at);
  const standing = (name: { width: number; height: number }, below?: Finger) => front && standOf(front, others, name, { faces: front.faces.length, near: Boolean(looked), finger: below });
  const letStand = () => {
    if (!label.current || !map.current?.offsetWidth) return;
    const unit = INDIA.width / map.current.offsetWidth;
    const { x, y } = standing({ width: label.current.offsetWidth * unit, height: label.current.offsetHeight * unit }, finger.current)!;
    label.current.style.setProperty("--x", `${x}`);
    label.current.style.setProperty("--y", `${y}`);
  };
  useLayoutEffect(() => {
    letStand();
  });
  const onResize = useEffectEvent(letStand);
  useLayoutEffect(() => {
    const size = new ResizeObserver(() => onResize());
    size.observe(map.current!);
    return () => size.disconnect();
  }, []);

  /* ---- a mouse */
  const pointOf = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const { left, top, width } = map.current!.getBoundingClientRect();
    const unit = INDIA.width / width;
    return { x: (clientX - left) * unit, y: (clientY - top) * unit, unit };
  };
  const onClick = (event: MouseEvent) => {
    // The keyboard and a screen reader press one certain button. Everybody else means whatever lies nearest.
    const pressed = event.detail === 0 && event.target instanceof Element && event.target.closest<HTMLElement>("[data-place]")?.dataset.place;
    const slug = pressed || nearestTo(pointOf(event), awake, REACH, near)?.slug;
    if (!slug) return;
    onChoose(slug);
    // The arrow keys go on from there.
    map.current!.querySelector<HTMLElement>(`[data-place="${slug}"]`)?.focus({ preventScroll: true });
  };

  /* ---- a finger */
  const touch = useRef<{ id: number; x: number; y: number; slides: boolean }>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const slideTo = (event: PointerEvent) => {
    finger.current = pointOf(event);
    const found = nearestTo(finger.current, awake, Infinity, near);
    if (!found) return;
    if (found.slug === near) return letStand();
    navigator.vibrate?.(6);
    setNear(found.slug);
    onChoose(found.slug);
  };
  const beginToSlide = (event: PointerEvent) => {
    if (!touch.current || touch.current.slides) return;
    clearTimeout(timer.current);
    touch.current.slides = true;
    setSlid(true);
    map.current!.setPointerCapture?.(touch.current.id);
    slideTo(event);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    clearTimeout(timer.current);
    touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY, slides: false };
    timer.current = setTimeout(() => beginToSlide(event), REST);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "mouse") return setNear(nearestTo(pointOf(event), awake, REACH, near)?.slug);
    if (touch.current?.id !== event.pointerId) return;
    if (touch.current.slides) return slideTo(event);
    const [aside, along] = [Math.abs(event.clientX - touch.current.x), Math.abs(event.clientY - touch.current.y)];
    if (aside > ASIDE && aside > along) beginToSlide(event);
    else if (along > ASIDE + 2) clearTimeout(timer.current);
  };
  const lift = () => {
    if (!touch.current) return;
    clearTimeout(timer.current);
    touch.current = undefined;
    timer.current = setTimeout(() => {
      finger.current = undefined;
      setNear(undefined);
    }, STAY);
  };
  useEffect(() => {
    // Only a finger that slides over the map already holds the page still.
    const field = map.current!;
    const hold = (event: TouchEvent) => touch.current?.slides && event.preventDefault();
    field.addEventListener("touchmove", hold, { passive: false });
    return () => {
      field.removeEventListener("touchmove", hold);
      clearTimeout(timer.current);
      [touch.current, finger.current] = [undefined, undefined];
      setNear(undefined);
    };
  }, []);

  /* ---- the keyboard */
  const onFocus = ({ target }: FocusEvent<HTMLElement>) => {
    if (target.matches(":focus-visible")) setNear(target.dataset.place);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const here = awake.findIndex(({ slug }) => slug === (event.target as HTMLElement).dataset.place);
    const to = { ArrowRight: here + 1, ArrowDown: here + 1, ArrowLeft: here - 1, ArrowUp: here - 1, Home: 0, End: -1 }[event.key];
    if (to === undefined || here < 0) return;
    event.preventDefault();
    map.current!.querySelector<HTMLElement>(`[data-place="${awake.at(to % awake.length)!.slug}"]`)!.focus({ preventScroll: true });
  };

  const guess = standing({ width: ((words?.length ?? 0) * 0.46 + 1) * LETTER, height: 1.3 * LETTER });
  /* The places are the buttons. The map around them only makes them larger, and passes the arrow keys on. */
  /* oxlint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/prefer-tag-over-role */
  return (
    <div
      ref={map}
      role="group"
      aria-label="Map of India"
      className={clsx(styles.map, looked && styles.looking)}
      style={vars({ "--slip": SLIP, "--chosen": LARGER.chosen, "--near": LARGER.near })}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={lift}
      onPointerCancel={lift}
      onPointerLeave={({ pointerType }) => pointerType === "mouse" && setNear(undefined)}
      onContextMenu={(event) => touch.current && event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      onFocus={onFocus}
      onBlur={() => touch.current || setNear(undefined)}
      onKeyDown={onKeyDown}
    >
      <div className={styles.land}><Land state={state} /></div>
      <svg className={styles.lines} viewBox={`0 0 ${INDIA.width} ${INDIA.height}`} aria-hidden="true">
        {places.map((place) => {
          const [{ slug, spot, resting }, at] = [place, atOf(place)];
          return (
            <g key={slug} className={clsx(slug === front?.slug && styles.front, resting && styles.resting)}>
              {(place.at || slug === front?.slug) && <line x1={spot.x} y1={spot.y} x2={at.x} y2={at.y} />}
              <circle cx={spot.x} cy={spot.y} r="5" />
            </g>
          );
        })}
      </svg>
      {front && <span className={styles.sun} style={vars({ "--x": front.spot.x, "--y": front.spot.y })} />}
      {places.map((place) => (
        <Bundle key={place.slug} place={place} chosen={place.slug === chosen} near={place.slug === looked?.slug} reachable={place.slug === first} />
      ))}
      {front && guess && (
        <p ref={label} key={`${front.slug} ${Boolean(looked)}`} className={styles.name} style={vars({ "--x": guess.x, "--y": guess.y })} aria-hidden="true">
          {front.name}{looked && front.note && <span className={styles.note}> {front.note}</span>}
        </p>
      )}
      <p className={clsx(styles.hint, slid && styles.known)} aria-hidden="true">Slide over the map</p>
    </div>
  );
}

/** A place without portraits on the map has them just above its dot while it is in front. */
const atOf = ({ spot, at }: SaintsPlace): Spot => at ?? { x: spot.x, y: spot.y + (spot.y > 130 ? -92 : 92) };

type BundleProps = { place: SaintsPlace; chosen: boolean; near: boolean; reachable: boolean };

/** The portraits of one place, like cards in a hand. They open when it comes forward. */
const Bundle = memo(function Bundle({ place, chosen, near, reachable }: BundleProps) {
  const { slug, name, note, at, faces, print, resting } = place;
  const { x, y } = atOf(place);
  return (
    <button
      type="button"
      data-place={slug}
      className={clsx(styles.place, !at && styles.quiet, chosen && styles.chosen, near && styles.near, resting && styles.resting)}
      style={vars({ "--x": x, "--y": y })}
      tabIndex={reachable ? 0 : -1}
      aria-pressed={chosen}
      aria-label={note ? `${name}, ${note}` : name}
      aria-hidden={resting}
      disabled={resting}
    >
      <Hand faces={faces} print={print} />
    </button>
  );
});

/** While somebody slides through the years, only those hands are drawn again in which somebody comes or goes. */
const Hand = memo(function Hand({ faces, print }: Pick<SaintsPlace, "faces" | "print">) {
  return (
    <span className={styles.hand}>
      {faces.map((face) => <Slip key={face.slug} {...face} />)}
      {!faces.length && print && <span className={styles.slip}><Picture of={print} fill sizes="4rem" decorative /></span>}
    </span>
  );
}, (one, other) => one.print === other.print && one.faces.length === other.faces.length && one.faces.every(({ slug }, index) => slug === other.faces[index].slug));

/** Printed in the ink of the saint's cover. */
function Slip({ name, ground, portrait }: SaintsPlace["faces"][number]) {
  return <span className={styles.slip}><span data-ground={ground} style={vars({ "--print": portrait && `url(#${portrait.toned ? "tone" : "ink"}-${ground})` })}><Face portrait={portrait} name={name} /></span></span>;
}
