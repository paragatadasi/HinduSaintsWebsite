"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { HOURS } from "@/lib/design/sitting";
import { vars } from "@/lib/design/vars";
import styles from "./hours.module.css";

type Props = {
  /** The place it is light over. */
  over: string;
  /** 0 to 2 (lib/design/sitting.ts). */
  hour: number;
  onChange: (hour: number) => void;
  /** Somebody is about to choose one of these. */
  onReach: (...hours: number[]) => void;
  silent: boolean;
};

const ICONS = ["dawn", "dusk", "night"] as const;

/** The hours of the day over a painted place. Three of them have a name, and the light can be stopped anywhere between them. */
export function Hours({ over, hour, onChange, onReach, silent }: Props) {
  const [held, setHeld] = useState(false);
  const near = Math.round(hour);
  const said = Number.isInteger(hour) ? HOURS[hour] : `Between ${HOURS[Math.floor(hour)].toLowerCase()} and ${HOURS[Math.ceil(hour)].toLowerCase()}`;
  return (
    <fieldset className={styles.hours} aria-label={`The hours of the day in ${over}`} inert={silent} style={vars({ "--hour": hour })} data-held={held || undefined}>
      <div className={`type-action ${styles.names}`}>
        {HOURS.map((name, at) => (
          <button key={name} type="button" aria-pressed={at === near} onPointerEnter={() => onReach(at)} onFocus={() => onReach(at)} onClick={() => onChange(at)}>
            <Icon name={ICONS[at]} />{name}
          </button>
        ))}
      </div>
      <div className={styles.rule}>
        <span className={styles.stone} />
        <input
          type="range" min={0} max={2} step={0.05} value={hour}
          aria-label={`Light over ${over}`} aria-valuetext={said}
          onPointerEnter={() => onReach(Math.min(Math.floor(hour) + 1, 2))}
          onFocus={() => onReach(Math.min(Math.floor(hour) + 1, 2))}
          onPointerDown={() => setHeld(true)}
          onPointerUp={() => setHeld(false)}
          onPointerCancel={() => setHeld(false)}
          onChange={({ target }) => onChange(Number(target.value))}
        />
      </div>
    </fieldset>
  );
}
