"use client";

import { memo, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { Face } from "@/components/pictures/face";
import { ordinalOf } from "@/lib/centuries";
import { vars } from "@/lib/design/vars";
import { useJourney } from "@/lib/journey";
import styles from "./centuries.module.css";
import type { Person, Row } from "./timeline";

type Props = {
  ref: Ref<HTMLOListElement>;
  rows: Row[];
  people: Person[];
  chosen: number;
  onChoose: (index: number) => void;
};

/** How long a pointer rests on a face before it comes forward, in milliseconds. One that only passes by never does. */
const REST = 110;

/**
 * One row for each century, with everybody who lived in it. The Tab key finds the chosen face, the arrow keys go on from
 * there, so nobody has to pass four hundred buttons.
 */
export function Centuries({ ref, rows, people, chosen, onChoose }: Props) {
  const { met } = useJourney();
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(resting.current), []);

  const onPointerMove = ({ pointerType, target, movementX, movementY }: PointerEvent) => {
    // Safari also speaks of a move when the page was scrolled under a pointer that lies still.
    if (!movementX && !movementY) return;
    clearTimeout(resting.current);
    const face = (target as Element).closest<HTMLElement>("[data-person]");
    if (face && pointerType === "mouse") resting.current = setTimeout(() => onChoose(Number(face.dataset.person)), REST);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const faces = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-person]")];
    const face = event.target as HTMLElement;
    const [at, century] = [faces.indexOf(face), face.closest("ul")];
    const ways: Record<string, () => HTMLElement | undefined> = {
      ArrowRight: () => faces[at + 1],
      ArrowLeft: () => faces[at - 1],
      ArrowDown: () => across(faces, face, 1),
      ArrowUp: () => across(faces, face, -1),
      Home: () => faces.find((other) => century?.contains(other)),
      End: () => faces.findLast((other) => century?.contains(other))
    };
    const next = ways[event.key]?.();
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    bringIntoView(next);
    onChoose(Number(next.dataset.person));
  };

  // Somebody can stand in several rows. The Tab key finds them where they were chosen, or else in the first one.
  const [used, setUsed] = useState(0);
  const start = rows[used].people.includes(chosen) ? used : rows.findIndex((row) => row.people.includes(chosen));
  // The keys move from face to face. Each of them is a button of its own.
  /* oxlint-disable jsx-a11y/no-noninteractive-element-interactions */
  return (
    <ol ref={ref} className={styles.rows} onKeyDown={onKeyDown} onPointerMove={onPointerMove} onPointerLeave={() => clearTimeout(resting.current)}>
      {rows.map(({ century, people: here }, row) => (
        <li key={century ?? "undated"} className={styles.row} onFocus={() => setUsed(row)}>
          <Century century={century} />
          <ul className={styles.faces}>
            {here.map((index) => (
              <li key={index}>
                <Stamp person={people[index]} index={index} chosen={index === chosen} reachable={index === chosen && row === start} met={met.includes(people[index].slug)} onChoose={onChoose} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function Century({ century }: { century?: number }) {
  if (century === undefined) return <h2 className={`type-action ${styles.century}`}><em>Undated</em></h2>;
  const { number, ending } = ordinalOf(century);
  return (
    <h2 className={`type-heading ${styles.century}`}>
      {number}<span className={styles.ending}>{ending}</span><span className="unseen"> century</span>
      {century < 0 && <span className={`type-caps ${styles.era}`}> BCE</span>}
    </h2>
  );
}

type StampProps = { person: Person; index: number; chosen: boolean; reachable: boolean; met: boolean; onChoose: (index: number) => void };

/** Printed in grey, until somebody chooses it or has been on this saint's page. */
const Stamp = memo(function Stamp({ person: { name, portrait, ground, dates }, index, chosen, reachable, met, onChoose }: StampProps) {
  const ink = portrait && (chosen || met) ? `url(#${portrait.toned ? "tone" : "ink"}-${ground})` : undefined;
  return (
    <button
      type="button"
      data-person={index}
      className={styles.stamp}
      style={vars({ "--print": ink })}
      aria-pressed={chosen}
      aria-label={dates ? `${name}, ${dates}` : name}
      tabIndex={reachable ? 0 : -1}
      onClick={() => onChoose(index)}
    >
      <Face portrait={portrait} name={name} />
    </button>
  );
});

/** The face closest to this one in the next line below (1) or above (−1), also when that is another century. */
function across(faces: HTMLElement[], from: HTMLElement, way: 1 | -1) {
  const { left, top } = from.getBoundingClientRect();
  const others = faces.map((face) => ({ face, box: face.getBoundingClientRect() })).map(({ face, box }) => ({ face, down: (box.top - top) * way, aside: Math.abs(box.left - left) })).filter(({ down }) => down > 1);
  const line = Math.min(...others.map(({ down }) => down));
  return others.filter(({ down }) => down < line + 1).toSorted((one, other) => one.aside - other.aside)[0]?.face;
}

/** Scrolls only when the face cannot be seen: outside the screen, or behind what stays above it. */
export function bringIntoView(face: Element) {
  const { left, top, width, height } = face.getBoundingClientRect();
  if (face.contains(document.elementFromPoint(left + width / 2, top + height / 2))) return;
  face.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
