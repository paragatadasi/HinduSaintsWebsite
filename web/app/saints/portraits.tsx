"use client";

import { useEffect } from "react";
import { Action } from "@/components/actions/action";
import { Choices } from "@/components/actions/choices";
import { Bar } from "@/components/frame/bar";
import { Encounter } from "@/components/movement/encounter";
import { useNamedDeck } from "@/components/movement/use-deck";
import type { CoverSaint } from "@/components/pictures/cover";
import styles from "./saints.module.css";

/**
 * The fan, and the line above it. Whoever is in front comes along to the timeline. Somebody who comes back from there
 * (/saints#kabir) is in front of the fan again, or is found on the wall.
 */
export function Portraits({ greeting }: { greeting: Array<CoverSaint & { slug: string }> }) {
  const deck = useNamedDeck(greeting.map(({ slug }) => slug));
  useEffect(() => { document.getElementById(location.hash.slice(1))?.focus({ preventScroll: true }); }, []);

  const search = () => {
    const wall = document.getElementById("everybody")!;
    wall.querySelector("input")!.focus({ preventScroll: true });
    wall.scrollIntoView();
  };
  return (
    <>
      <Bar>
        <Choices
          label="Ways to see the saints"
          options={[{ label: "Portraits", value: "/saints" }, { label: "Timeline", value: deck.at ? `/timeline#${greeting[deck.index].slug}` : "/timeline" }]}
          chosen="/saints"
        />
        <Action arrow="down" tone="quiet" onClick={search}>Find a saint</Action>
      </Bar>
      <div className={styles.fan}><Encounter saints={greeting} deck={deck}><Action href="#everybody" arrow="down">All saints</Action></Encounter></div>
    </>
  );
}
