"use client";

import clsx from "clsx";
import { useEffect, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Medallion } from "@/components/pictures/medallion";
import { Morph } from "@/components/pictures/morph";
import { vars } from "@/lib/design/vars";
import type { Circle, Ground, Portrait, Relation, RelationKind } from "@/lib/library/records";
import { arrange, GROWN, HANG, LARGER, LINE, nextIn, TO_NAME, WIDE, type Arranged, type Place, type Scene, type Shape } from "./arrange";
import { Sun, Wake } from "./light";
import { among, wayBetween } from "./network";
import { curve, linesIn, WHOSE, type Overview } from "./overview";
import styles from "./sky.module.css";
import { Strand } from "./thread";
import { bondOf, bondWith, KINDS, listed } from "./words";

/** Somebody with a face in the sky. */
export type Face = { slug: string; label: string; ground: Ground; portrait?: Portrait };

type Props = {
  /** Who is in the middle, and whom somebody came from. The thread between the two stays lit. With nobody there, all lives are seen at once. */
  scene: Omit<Scene, "middle"> & { middle?: string };
  shape: Shape;
  /** Where everybody stands in this scene, if somebody has reckoned it before. */
  arranged?: Arranged;
  /** All lives at once, in a sky that can show them. */
  all?: Overview;
  people: Map<string, Face>;
  relations: Relation[];
  circles: Circle[];
  /** The id of the words about the arrow keys. */
  hint: string;
  /** On a saint's page: that saint. Their portrait is on the page already. Everybody else's page grows out of their face. */
  home?: string;
  /** Where somebody comes to who chooses the one in the middle once more: "Meet Kabir". Absent for somebody without a page. */
  onwards?: string;
  onChoose: (slug: string) => void;
  className?: string;
};

const ARROWS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

/**
 * A web of faces, with one life in the middle or with all of them at once. Where everybody stands comes from arrange.ts
 * and overview.ts. This only draws it, and moves it when somebody else comes into the middle. The red sun goes along, and
 * so does its light on the water.
 */
export function Sky({ scene, shape, arranged, all, people, relations, circles, hint, home, onwards, onChoose, className }: Props) {
  const { middle, before, ties, nameOf } = scene;
  const { places, height } = useMemo(() => (middle ? (arranged ?? arrange({ ...scene, middle }, shape)) : all!), [arranged, all, middle, scene, shape]);
  const [pointed, setPointed] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const { shift, leaving, hasMoved, isNew, cameFrom } = useTurn(places, all);

  // Nodes keep their order while everything moves. A node that changes its place in the page would jump.
  const shown = new Map([...leaving, ...places].map((place) => [place.slug, place]));
  const isGone = (slug: string) => leaving.some((place) => place.slug === slug);
  const first = middle ?? places[0].slug;
  const reached = focused && !isGone(focused) && shown.has(focused) ? focused : first;

  /** Whoever somebody points at, and the way from there to the middle. Everybody else steps back meanwhile. */
  const seen = pointed && pointed !== middle && shown.has(pointed) && !isGone(pointed) ? pointed : undefined;
  const way = seen && ((middle && wayBetween(ties, seen, middle)) || [seen]);
  /** The circle somebody points at, while all lives are seen at once. */
  const circle = middle ? undefined : circles.find(({ heart }) => heart === seen);
  const inside = circle && among(relations, circle.saints);
  const cameAlong = before && middle && shown.has(before) ? wayBetween(ties, before, middle) : undefined;

  /** Whom somebody is connected with across the edge of the circle in focus. */
  const isOutside = (slug: string) => Boolean(shown.get(slug)?.outside);
  const across = (slug: string) => (scene.circle ? [...ties.get(slug)!.keys()].filter((other) => shown.has(other) && !isGone(other) && isOutside(other) !== isOutside(slug)) : []);
  const beyond = seen ? across(seen) : [];
  const lit = new Set(inside?.map(({ between }) => pairOf(...between)) ?? [...pairsOf(way || cameAlong), ...beyond.map((other) => pairOf(seen!, other))]);
  const leading = scene.circle && middle ? relations.filter(({ between }) => between.every((slug) => shown.has(slug) && !isGone(slug)) && between.some(isOutside)) : [];
  const [own, others] = [true, false].map((isOwn) => leading.filter(({ between }) => between.includes(middle!) === isOwn && !between.every(isOutside)));

  /** What is read aloud after a name, because the threads cannot be. */
  const bond = ({ slug }: Place) => {
    if (slug === middle) return `in the middle${onwards ? `. ${onwards}` : ""}`;
    const from = middle && wayBetween(ties, slug, middle);
    if (!middle || !from) return "";
    if (from.length === 2) return bondWith(ties.get(slug)!.get(middle)!, slug, nameOf(middle));
    // At the edge it counts to whom in the circle somebody belongs.
    const friends = isOutside(slug) ? across(slug) : [];
    if (friends.length === 1) return bondWith(ties.get(slug)!.get(friends[0])!, slug, nameOf(friends[0]));
    if (friends.length) return `Connected with ${friends.length > 3 ? `${friends.length} of these lives` : listed(friends.map(nameOf))}`;
    return `through ${listed(from.slice(1, -1).map(nameOf))}`;
  };
  /** The same for the eyes, in as few words as can be. */
  const inShort = (place: Place) => {
    if (circle) return `${circle.saints.length} lives`;
    const relation = middle && ties.get(place.slug)?.get(middle);
    return relation ? bondOf(relation, place.slug) : bond(place);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const next = event.key === "Home" ? first : ARROWS[event.key] && nextIn(places, reached, ARROWS[event.key]);
    if (!next) return;
    event.preventDefault();
    event.currentTarget.closest("ul")!.querySelector<HTMLElement>(`[data-slug="${next}"]`)!.focus();
  };

  return (
    <>
      <div className={clsx(styles.sky, className)} style={vars({ "--high": height, "--type": shape.type, "--largest": GROWN * shape.faces[0], "--larger": LARGER, "--line-height": LINE, "--to-name": TO_NAME, "--whose": WHOSE })}>
        <div className={styles.stage} data-moved={hasMoved || undefined} data-looking={Boolean(seen) || undefined} style={vars({ "--shift-x": shift[0], "--shift-y": shift[1] })}>
          <svg className={styles.threads} viewBox="0 0 100 100" data-threads aria-hidden="true">
            {all && (
              <g className={styles.everybody} data-gone={Boolean(middle) || undefined}>
                <Everybody all={all} relations={relations} />
                {inside && <g className={styles.bright}><Everybody all={all} relations={inside} who={circle!.saints} /></g>}
              </g>
            )}
            {relations.map(({ between: [one, other], kind }) => {
              const [from, to] = [shown.get(one), shown.get(other)];
              if (!from || !to || from.outside || to.outside) return null;
              const pair = pairOf(one, other);
              return (
                <g key={pair} className={styles.thread} data-reach={from.step === to.step || !middle ? "beside" : Math.min(from.step, to.step)} data-lit={lit.has(pair) || undefined} data-gone={isGone(one) || isGone(other) || undefined} data-new={isNew(one) || isNew(other) || undefined} style={vars({ "--from-x": from.x, "--from-y": from.y, "--to-x": to.x, "--to-y": to.y })}>
                  <Strand kind={kind} d={`M0 0Q.5 ${HANG} 1 0`} />
                </g>
              );
            })}
            {leading.length > 0 && (
              <g key={places.map(({ x, y }) => `${x} ${y}`).join()} className={styles.leading}>
                <g><Leading relations={others} shown={shown} /></g>
                <g data-own=""><Leading relations={own} shown={shown} /></g>
                <g data-lit=""><Leading relations={leading.filter(({ between }) => lit.has(pairOf(...between)))} shown={shown} /></g>
              </g>
            )}
          </svg>
          <ul className={styles.faces} aria-label={middle ? `Lives around ${nameOf(middle)}` : "Circles of lives"} ref={watchPortraits}>
            {[...people.keys()].flatMap((slug) => shown.get(slug) ?? []).map((place) => {
              const { slug, step, x, y, size, reach, sun, ring, name, above, outside } = place;
              const { label, portrait } = people.get(slug)!;
              const stands = circles.find((other) => other.slug === place.circle);
              const star = cameFrom[slug];
              const face = <Medallion portrait={portrait} name={label} ground="night" size="100%" seen={SEEN[outside ? 2 : step ? 1 : 0]} />;
              return (
                <li key={slug} className={styles.place} data-step={step} data-sun={sun || undefined} data-named={Boolean(name)} data-outside={outside && (middle && ties.get(slug)!.has(middle) ? "near" : "far")} data-lit={(way && way.includes(slug)) || beyond.includes(slug) || undefined} data-new={isNew(slug) || undefined} data-star={Boolean(star) || (!middle && isGone(slug)) || undefined} inert={isGone(slug)} style={vars({ "--x": x, "--y": y, "--size": size, "--reach": reach, "--above": above ? 1 : 0, ...(star && { "--shift-x": x - star[0], "--shift-y": y - star[1] }) })}>
                  <button
                    type="button"
                    className={styles.face}
                    data-slug={slug}
                    tabIndex={slug === reached ? 0 : -1}
                    aria-current={slug === middle ? "true" : undefined}
                    aria-describedby={slug === first ? hint : undefined}
                    onClick={() => onChoose(slug)}
                    onKeyDown={onKeyDown}
                    // A touch gives the focus, too, but nobody points with a finger.
                    onFocus={({ currentTarget }) => {
                      setFocused(slug);
                      if (currentTarget.matches(":focus-visible")) setPointed(slug);
                    }}
                    onBlur={() => setPointed(undefined)}
                    // Only a pointer that moves means somebody. Faces also come to rest below one that does not, and the browser says that it moved by nothing. A finger moves the page.
                    onPointerMove={({ pointerType, movementX, movementY }: PointerEvent) => pointerType !== "touch" && (movementX || movementY) && setPointed(slug)}
                    onPointerLeave={({ pointerType }: PointerEvent) => pointerType !== "touch" && setPointed(undefined)}
                  >
                    <span className={styles.disc} data-disc data-ring={ring || undefined}>
                      <Sun />
                      {/* Two skies are sent, and a page that opens answers to both names (components/pictures/morph.tsx). */}
                      {slug === home ? face : <Morph of={shape === WIDE ? "fan" : "saint"} slug={slug}>{face}</Morph>}
                    </span>
                    <span key={[stands ? "circle" : step ? "around" : "middle", above, ...(name ?? [])].join()} className={styles.name} data-name>
                      {(name ?? [label]).map((line, index) => <span key={line} className={styles.line}>{index > 0 && " "}{line}</span>)}
                      {stands && stands.title !== label && <span className={styles.whose}> {label}</span>}
                      <span className="unseen">, {stands ? `${stands.saints.length} lives` : bond(place)}</span>
                    </span>
                  </button>
                  {slug === seen && (
                    <span className={styles.slip} data-ground="paper" data-below={y - reach < SLIP || undefined} aria-hidden="true">
                      <strong className="type-name">{label}</strong>
                      <span className="type-small quiet">{inShort(place)}</span>
                    </span>
                  )}
                  {slug === middle && slug === pointed && onwards && <span className={clsx("type-action", styles.slip, styles.onwards)} data-ground="paper" data-below={!above || undefined} aria-hidden="true">{onwards}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {all?.places.map(({ slug, x, sun }) => sun && <Wake key={slug} x={x} high={all.height} wide={shape === WIDE} gone={Boolean(middle)} small />)}
      <Wake x={middle ? places[0].x : 50} high={height} wide={shape === WIDE} gone={!middle} />
    </>
  );
}

/** How wide a face is in the middle, around it, and at the edge of a circle. */
const SEEN = ["(width < 720px) 7rem, 11rem", "(width < 720px) 4.5rem, 7rem", "(width < 720px) 2.4rem, 3rem"];

/** How much room the slip of paper above a face needs there, in parts of the stage. Without it, it hangs below. */
const SLIP = 9;

/** The threads that lead out of a circle. All of one kind are one line, and none of them moves: once everybody has arrived, they are there. */
function Leading({ relations, shown }: { relations: Relation[]; shown: Map<string, Place> }) {
  return (Object.keys(KINDS) as RelationKind[]).map((kind) => {
    const curves = relations.filter((relation) => relation.kind === kind).map(({ between: [from, to] }) => curve(shown.get(from)!, shown.get(to)!));
    return curves.length > 0 && <Strand key={kind} kind={kind} d={curves.join("")} />;
  });
}

function Everybody({ all, relations, who }: { all: Overview; relations: Relation[]; who?: string[] }) {
  const { threads, dots } = useMemo(() => linesIn(all, relations, who), [all, relations, who]);
  return <><path className={styles.lines} d={threads} />{dots.map((d, size) => <path key={size} className={styles.dots} data-size={size} d={d} />)}</>;
}

/** Marks every portrait that is there, or will never come. A new face waits for its own (sky.module.css). */
const watchPortraits = (faces: HTMLUListElement) => {
  const mark = (img: EventTarget | null) => {
    if (img instanceof HTMLImageElement && img.complete) img.dataset.come = "";
  };
  const onEnd = ({ target }: Event) => mark(target);
  faces.querySelectorAll("img").forEach(mark);
  faces.addEventListener("load", onEnd, true);
  faces.addEventListener("error", onEnd, true);
  return () => {
    faces.removeEventListener("load", onEnd, true);
    faces.removeEventListener("error", onEnd, true);
  };
};

const pairOf = (one: string, other: string) => [one, other].toSorted().join(" ");
const pairsOf = (way: string[] = []) => way.slice(1).map((slug, index) => pairOf(way[index], slug));

/**
 * Whoever has no place any more goes along for one more turn, in the direction in which everything moves, and fades. So
 * the sky moves as a whole, and somebody sees where they came from. Out of the view of all lives everybody comes from
 * their star, and goes back to it.
 */
function useTurn(places: Place[], all?: Overview) {
  const [turn, setTurn] = useState({ places, before: [] as Place[] });
  if (turn.places !== places) setTurn({ places, before: turn.places });
  // A page stays in memory when it is left. Whoever comes back finds everybody in their place already.
  useEffect(() => () => setTurn((last) => ({ ...last, before: [] })), []);
  // Whoever comes into the middle has moved as far as everybody has. Out there it is whoever was in the middle.
  const [to, from] = [places[0], turn.before[0]].flatMap((one) => (one ? [[places, turn.before].map((sky) => sky.find(({ slug }) => slug === one.slug))] : [])).find((pair) => pair.every(Boolean)) ?? [];
  const shift = to && from ? [to.x - from.x, to.y - from.y] : [0, 0];
  const stars = all?.stars ?? {};
  const leaving = turn.before.filter(({ slug }) => !places.some((place) => place.slug === slug)).map((place): Place => {
    const star = places === all?.places && stars[place.slug];
    return star ? { ...place, x: star[0], y: star[1] } : { ...place, x: place.x + shift[0], y: place.y + shift[1] };
  });
  const isNew = (slug: string) => turn.before.length > 0 && !turn.before.some((place) => place.slug === slug);
  return { shift, leaving, hasMoved: turn.before.length > 0, isNew, cameFrom: turn.before === all?.places ? stars : {} };
}
