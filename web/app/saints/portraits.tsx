"use client";

import { Action } from "@/components/actions/action";
import { Choices } from "@/components/actions/choices";
import { Bar } from "@/components/frame/bar";
import { Encounter, useFan, type Person } from "@/components/movement/encounter";
import { useNamedDeck } from "@/components/movement/use-deck";
import styles from "./saints.module.css";

/** The fan, and the line above it. Whoever is in front comes along to the timeline, and back from there (/saints#kabir). */
export function Portraits({ saints }: { saints: Person[] }) {
  const fan = useFan(saints);
  const deck = useNamedDeck(fan.map(({ slug }) => slug));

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
          options={[{ label: "Portraits", value: "/saints" }, { label: "Timeline", value: deck.at ? `/timeline#${fan[deck.index].slug}` : "/timeline" }]}
          chosen="/saints"
        />
        <Action arrow="down" tone="quiet" onClick={search}>Find a saint</Action>
      </Bar>
      <div className={styles.fan}><Encounter fan={fan} deck={deck}><Action href="#everybody" arrow="down">All saints</Action></Encounter></div>
    </>
  );
}
