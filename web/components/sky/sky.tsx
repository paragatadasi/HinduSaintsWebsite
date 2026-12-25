"use client";

import clsx from "clsx";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { Medallion } from "@/components/pictures/medallion";
import { vars } from "@/lib/design/vars";
import type { Ground, Portrait, Relation } from "@/lib/library/records";
import { arrange, GROWN, HANG, LARGER, LINE, nextIn, TO_NAME, type Arranged, type Place, type Scene, type Shape } from "./arrange";
import { wayBetween } from "./network";
import styles from "./sky.module.css";
import { Strand } from "./thread";
import { bondWith, listed } from "./words";

/** Somebody with a face in the sky. */
export type Face = { slug: string; label: string; ground: Ground; portrait?: Portrait };

type Props = {
  /** Who is in the middle, and whom somebody came from. The thread between the two stays lit. */
  scene: Scene;
  shape: Shape;
  /** Where everybody stands in this scene, if somebody has reckoned it before. */
  arranged?: Arranged;
  people: Map<string, Face>;
  relations: Relation[];
  /** The id of the words about the arrow keys. */
  hint: string;
  onChoose: (slug: string) => void;
  className?: string;
};

const ARROWS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

/**
 * A web of faces with one life in the middle. Where everybody stands comes from arrange.ts, how it is lit from the world
 * around it. This only draws it, and moves it when somebody else comes into the middle.
 */
export function Sky({ scene, shape, arranged, people, relations, hint, onChoose, className }: Props) {
  const { middle, before, ties, nameOf } = scene;
  const { places, height } = useMemo(() => arranged ?? arrange(scene, shape), [arranged, scene, shape]);
  const [pointed, setPointed] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const { shift, leaving, hasMoved } = useTurn(places);

  // Nodes keep their order while everything moves. A node that changes its place in the page would jump.
  const shown = new Map([...leaving, ...places].map((place) => [place.slug, place]));
  const isGone = (slug: string) => leaving.some((place) => place.slug === slug);
  const reached = focused && !isGone(focused) && shown.has(focused) ? focused : middle;

  const lit = new Set([before, pointed].flatMap((slug) => pairsOf(slug && shown.has(slug) ? wayBetween(ties, slug, middle) : undefined)));

  /** What is read aloud after a name, because the threads cannot be. */
  const bond = ({ slug, step }: Place) => {
    if (!step) return "in the middle";
    const way = wayBetween(ties, slug, middle);
    if (!way) return "";
    return way.length > 2 ? `through ${listed(way.slice(1, -1).map(nameOf))}` : bondWith(ties.get(slug)!.get(middle)!, slug, nameOf(middle));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const next = event.key === "Home" ? middle : ARROWS[event.key] && nextIn(places, reached, ARROWS[event.key]);
    if (!next) return;
    event.preventDefault();
    event.currentTarget.closest("ul")!.querySelector<HTMLElement>(`[data-slug="${next}"]`)!.focus();
  };

  return (
    <div className={clsx(styles.sky, className)} style={vars({ "--high": height, "--type": shape.type, "--largest": GROWN * shape.faces[0], "--larger": LARGER, "--line-height": LINE, "--to-name": TO_NAME })}>
      <div className={styles.stage} data-moved={hasMoved || undefined} style={vars({ "--shift-x": shift[0], "--shift-y": shift[1] })}>
        <svg className={styles.threads} viewBox="0 0 100 100" aria-hidden="true">
          {relations.map(({ between: [one, other], kind }) => {
            const [from, to] = [shown.get(one), shown.get(other)];
            if (!from || !to) return null;
            const pair = pairOf(one, other);
            return (
              <g key={pair} className={styles.thread} data-reach={from.step === to.step ? "beside" : Math.min(from.step, to.step)} data-lit={lit.has(pair) || undefined} data-gone={isGone(one) || isGone(other) || undefined} style={vars({ "--from-x": from.x, "--from-y": from.y, "--to-x": to.x, "--to-y": to.y })}>
                <Strand kind={kind} d={`M0 0Q.5 ${HANG} 1 0`} />
              </g>
            );
          })}
        </svg>
        <ul className={styles.faces} aria-label={`Lives around ${nameOf(middle)}`}>
          {[...people.keys()].flatMap((slug) => shown.get(slug) ?? []).map((place) => {
            const { slug, step, x, y, size, reach, ring, name, above } = place;
            const { label, portrait, ground } = people.get(slug)!;
            return (
              <li key={slug} className={styles.place} data-step={step} data-named={Boolean(name)} inert={isGone(slug)} style={vars({ "--x": x, "--y": y, "--size": size, "--reach": reach, "--above": above ? 1 : 0 })}>
                <button
                  type="button"
                  className={styles.face}
                  data-slug={slug}
                  tabIndex={slug === reached ? 0 : -1}
                  aria-current={step ? undefined : "true"}
                  aria-describedby={step ? undefined : hint}
                  onClick={() => onChoose(slug)}
                  onKeyDown={onKeyDown}
                  onFocus={() => {
                    setFocused(slug);
                    setPointed(slug);
                  }}
                  onBlur={() => setPointed(undefined)}
                  onPointerEnter={() => setPointed(slug)}
                  onPointerLeave={() => setPointed(undefined)}
                >
                  <span className={styles.disc} data-ring={ring || undefined}>
                    <span data-light />
                    <Medallion portrait={portrait} name={label} ground={ground} size="100%" />
                  </span>
                  <span key={step ? "around" : "middle"} className={styles.name}>
                    {(name ?? [label]).map((line, index) => <span key={line} className={styles.line}>{index > 0 && " "}{line}</span>)}
                    <span className="unseen">, {bond(place)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

const pairOf = (one: string, other: string) => [one, other].toSorted().join(" ");
const pairsOf = (way: string[] = []) => way.slice(1).map((slug, index) => pairOf(way[index], slug));

/**
 * Whoever has no place any more goes along for one more turn, in the direction in which everything moves, and fades. So
 * the sky moves as a whole, and somebody sees where they came from.
 */
function useTurn(places: Place[]) {
  const [turn, setTurn] = useState({ places, before: [] as Place[] });
  if (turn.places !== places) setTurn({ places, before: turn.places });
  // A page stays in memory when it is left. Whoever comes back finds everybody in their place already.
  useEffect(() => () => setTurn((last) => ({ ...last, before: [] })), []);
  const came = turn.before.find(({ slug }) => slug === places[0].slug);
  const shift = came ? [places[0].x - came.x, places[0].y - came.y] : [0, 0];
  const leaving = turn.before.filter(({ slug }) => !places.some((place) => place.slug === slug)).map((place): Place => ({ ...place, x: place.x + shift[0], y: place.y + shift[1] }));
  return { shift, leaving, hasMoved: turn.before.length > 0 };
}
