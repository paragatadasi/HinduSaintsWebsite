"use client";

import clsx from "clsx";
import { useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { Action } from "@/components/actions/action";
import { Lean } from "@/components/type/lean";
import { ordinalOf } from "@/lib/centuries";
import { vars } from "@/lib/design/vars";
import { drawLives, positionOf, yearAt, type LivesDrawing } from "./lives";
import styles from "./lives-line.module.css";
import { aliveIn, nameOfYear, type Life } from "./years";

type Props = {
  lives: Array<Life & { name: string }>;
  /** Without one, all eras. */
  year?: number;
  onYear: (year?: number) => void;
};

/** The drawing never grows taller than this. Hundreds of lives share its height: they grow finer and close up into hills. */
const TALLEST = 16;

/** A ruled line of years with every life above it. Whoever slides along it sees who was living, and a lotus opens at that year. */
export function LivesLine({ lives, year, onYear }: Props) {
  const id = useId();
  const drawing = useMemo(() => drawLives(lives), [lives]);
  const [glides, setGlides] = useState(false);
  const { length, rows, stretches, centuries } = drawing;
  if (!length) return null;

  const at = year === undefined ? 0 : positionOf(stretches, year);
  const living = lives.map((life) => year !== undefined && aliveIn(life, year));
  const names = lives.filter((_, index) => living[index]).map(({ name }) => name);
  const who = year === undefined ? "Slide to see who was living" : names.length > 1 ? `${names.length} saints living` : names.length ? `${names[0]} living` : "No recorded lives";
  const goTo = (position: number) => onYear(yearAt(stretches, position, at));

  return (
    <div className={clsx(styles.line, year !== undefined && styles.set, glides && styles.glides)} style={vars({ "--at": at / length, "--rows": Math.min(rows, TALLEST), "--fine": Math.max(0.5, Math.min(1.5, (1.9 * Math.min(rows, TALLEST)) / rows)) })}>
      <div className={styles.head}>
        <output htmlFor={id} aria-live="off" className={`type-heading ${styles.year}`}>{year === undefined ? <Lean>All *eras*</Lean> : nameOfYear(year)}</output>
        <span className="type-action quiet">{who}</span>
        {year !== undefined && (
          <span className={styles.back}>
            <Action
              tone="quiet"
              line
              onClick={() => {
                setGlides(true);
                onYear(undefined);
                document.getElementById(id)!.focus({ preventScroll: true });
              }}
            >
              All eras
            </Action>
          </span>
        )}
      </div>
      <div className={styles.chart}>
        <Slider id={id} at={at} length={length} says={year === undefined ? "All eras" : `${nameOfYear(year)}, ${who}`} onStart={() => setGlides(false)} onPosition={goTo} />
        <svg className={styles.lives} viewBox={`0 0 ${length} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
          <Strokes drawing={drawing} />
          {year !== undefined && <Strokes drawing={drawing} lit={living} />}
        </svg>
        <svg className={styles.ruler} viewBox={`0 0 ${length} 8`} preserveAspectRatio="none" aria-hidden="true"><path d={rulerOf(drawing)} /></svg>
        <div className={styles.centuries} aria-hidden="true">
          {centuries.map(({ century, at: middle }) => {
            const { number, ending } = ordinalOf(century);
            return <span key={century} style={vars({ "--at": middle / length })}>{number}<span className={styles.ending}>{ending}</span>{century < 0 && " BCE"}</span>;
          })}
        </div>
        <span className={styles.mark}><Lotus /></span>
      </div>
    </div>
  );
}

type SliderProps = {
  id: string;
  at: number;
  length: number;
  /** What a screen reader says about this position. */
  says: string;
  onStart: () => void;
  onPosition: (position: number) => void;
};

/** The slider lies over the whole drawing and cannot be seen itself. It comes first, so the lotus can show its focus. */
function Slider({ id, at, length, says, onStart, onPosition }: SliderProps) {
  const pressed = useRef<{ x: number; at: number }>(undefined);
  // Safari on a phone only drags, and nothing would happen close to the lotus. So a click anywhere goes to that year.
  const onClick = ({ clientX, detail, currentTarget }: MouseEvent) => {
    if (!detail || !pressed.current || Math.abs(clientX - pressed.current.x) > 3) return;
    const { left, width } = currentTarget.parentElement!.getBoundingClientRect();
    onPosition(Math.max(0, Math.min(length, Math.round(((clientX - left) / width) * length))));
  };
  return (
    <input
      id={id}
      type="range"
      min={0}
      max={length}
      value={at}
      aria-label="Living in the year"
      aria-valuetext={says}
      onChange={({ target }) => {
        onStart();
        onPosition(Number(target.value));
      }}
      onPointerDown={({ clientX }) => {
        pressed.current = { x: clientX, at };
      }}
      // A swipe that turns out to scroll the page leaves the year as it was.
      onPointerCancel={() => pressed.current && onPosition(pressed.current.at)}
      onClick={onClick}
    />
  );
}

/** All lives in one path, so a thousand of them weigh as much as one. A life with a single year is a point. */
function Strokes({ drawing: { strokes, rows }, lit }: { drawing: LivesDrawing; lit?: boolean[] }) {
  const [lines, points]: [string[], string[]] = [[], []];
  strokes.forEach((stroke, index) => {
    if (!stroke || (lit && !lit[index])) return;
    (stroke.long ? lines : points).push(`M${stroke.at} ${rows - stroke.row - 0.5}h${stroke.long}`);
  });
  return (
    <g className={lit && styles.lit}>
      <path d={lines.join("")} />
      <path d={points.join("")} className={styles.points} />
    </g>
  );
}

/** The line itself, its ticks, and two small strokes where it is folded. */
function rulerOf({ stretches, ticks }: LivesDrawing) {
  const line = stretches.map(({ from, to, at }, index) => `M${index ? at : 0} 0H${at + to - from}`);
  const folds = stretches.slice(0, -1).map(({ from, to, at }) => `M${at + to - from + 6} 4l6-8M${at + to - from + 12} 4l6-8`);
  return [...line, ...folds, ...ticks.small.map((at) => `M${at} 0v4`), ...ticks.large.map((at) => `M${at} 0v8`)].join("");
}

/** Closed for all eras, open at a year. */
const Lotus = () => (
  <svg className={styles.lotus} viewBox="0 0 32 24" aria-hidden="true">
    <path d="M1 11C7 11 12 15 15 23C8 24 2 19 1 11Z" />
    <path d="M31 11C25 11 20 15 17 23C24 24 30 19 31 11Z" />
    <path d="M7.5 5C13 8 15 14 15.5 23C9 20 6 13 7.5 5Z" />
    <path d="M24.5 5C19 8 17 14 16.5 23C23 20 26 13 24.5 5Z" />
    <path d="M16 1C21 7 21.5 15 16 23C10.5 15 11 7 16 1Z" />
  </svg>
);
